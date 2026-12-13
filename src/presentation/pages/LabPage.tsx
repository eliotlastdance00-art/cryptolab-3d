import { Suspense, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { completeLab, decodeShareState, findLab, SHARE_PARAM, type Lab } from '@application/index';
import { useDependencies } from '../app/dependencies';
import { LAB_VIEWS } from '../labs/registry';
import { CheckpointPanel } from '../checkpoints/CheckpointPanel';
import { ShareButton, SharedStateProvider } from '../share/SharedState';
import { NotFoundPage } from './NotFoundPage';

export function LabPage() {
  const { id = '' } = useParams();
  const [search] = useSearchParams();
  const shared = search.get(SHARE_PARAM);
  const lab = findLab(id);
  if (!lab) return <NotFoundPage />;
  // Keyed by lab and shared link: opening another lab or link starts with fresh state.
  return <LabArticle key={`${lab.id}?${shared ?? ''}`} lab={lab} shared={shared} />;
}

/** Decodes a shared link once; a bad link falls back to defaults with a message. */
function useSharedLink(lab: Lab, shared: string | null) {
  const [decoded] = useState(() => (shared ? decodeShareState(lab.id, shared) : null));
  if (!decoded) return { initial: { params: {} }, notice: undefined };
  if (!decoded.ok) return { initial: { params: {} }, notice: decoded.error };
  const { state, ignored } = decoded.value;
  const notice = ignored.length
    ? `Linkdäki käbir sazlamalar nädogrydy, adaty bahalar ulanyldy: ${ignored.join(', ')}.`
    : undefined;
  return { initial: state.step === undefined ? { params: state.params } : state, notice };
}

function LabArticle({ lab, shared }: { lab: Lab; shared: string | null }) {
  const { progress } = useDependencies();
  const [done, setDone] = useState(() => progress.loadCompleted().has(lab.id));
  const { initial, notice } = useSharedLink(lab, shared);

  const View = lab.status === 'available' ? LAB_VIEWS[lab.id] : undefined;

  return (
    <SharedStateProvider lab={lab.id} initial={initial}>
      <article className={View ? 'lab-page is-wide' : 'lab-page'}>
        <Link to="/">← Ähli laboratoriýalar</Link>
        <header className="lab-header">
          <div>
            <h1>
              {String(lab.order).padStart(2, '0')}. {lab.title}
            </h1>
            <p className="lab-topic">{lab.mathTopic}</p>
          </div>
          {View && (
            <div className="lab-actions">
              <ShareButton />
              <button
                className="complete"
                disabled={done}
                onClick={() => {
                  completeLab(progress, lab.id);
                  setDone(true);
                }}
              >
                {done ? 'Tamamlandy ✓' : 'Tamamladym'}
              </button>
            </div>
          )}
        </header>
        {notice && (
          <p className="notice" role="status">
            {notice}
          </p>
        )}
        {View ? (
          <>
            <Suspense fallback={<p className="muted">3D sahna ýüklenýär…</p>}>
              <View />
            </Suspense>
            <CheckpointPanel lab={lab.id} />
          </>
        ) : (
          <>
            <p>{lab.summary}</p>
            <p className="notice">
              Bu laboratoriýa taýýarlanýar. Ösüşi GitHub-daky issue-lerde yzarlaň.
            </p>
          </>
        )}
      </article>
    </SharedStateProvider>
  );
}
