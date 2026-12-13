import { Suspense, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { completeLab, findLab, type Lab } from '@application/index';
import { useDependencies } from '../app/dependencies';
import { LAB_VIEWS } from '../labs/registry';
import { CheckpointPanel } from '../checkpoints/CheckpointPanel';
import { NotFoundPage } from './NotFoundPage';

export function LabPage() {
  const { id = '' } = useParams();
  const lab = findLab(id);
  if (!lab) return <NotFoundPage />;
  // Keyed by lab: moving from one lab to another (same route) starts with fresh state.
  return <LabArticle key={lab.id} lab={lab} />;
}

function LabArticle({ lab }: { lab: Lab }) {
  const { progress } = useDependencies();
  const [done, setDone] = useState(() => progress.loadCompleted().has(lab.id));

  const View = lab.status === 'available' ? LAB_VIEWS[lab.id] : undefined;

  return (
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
        )}
      </header>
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
  );
}
