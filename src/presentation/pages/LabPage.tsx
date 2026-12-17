import { Suspense, useEffect, useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import {
  completeLab,
  decodeShareState,
  findLab,
  getLessonContext,
  message,
  SHARE_PARAM,
  type Lab,
  type Language,
  type Message,
} from '@application/index';
import { useDependencies } from '../app/dependencies';
import { LessonNeeds, LessonNext } from '../components/LessonLinks';
import { LAB_VIEWS } from '../labs/registry';
import { CheckpointPanel } from '../checkpoints/CheckpointPanel';
import { useI18n } from '../i18n';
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
  const none = { initial: { params: {} }, notice: undefined, lang: undefined };
  if (!decoded) return none;
  if (!decoded.ok) return { ...none, notice: decoded.error };
  const { state, ignored } = decoded.value;
  const notice: Message | undefined = ignored.length
    ? message('share.ignored', { names: ignored.join(', ') })
    : undefined;
  const initial = state.step === undefined ? { params: state.params } : state;
  return { initial, notice, lang: state.lang };
}

/**
 * A shared link opens in the language it was shared in; the learner can switch
 * back. Runs once per link: LabArticle is keyed by it and setLanguage is stable.
 */
function useLinkLanguage(lang: Language | undefined) {
  const { setLanguage } = useI18n();
  useEffect(() => {
    if (lang) setLanguage(lang);
  }, [lang, setLanguage]);
}

function LabArticle({ lab, shared }: { lab: Lab; shared: string | null }) {
  const { progress } = useDependencies();
  const [completed, setCompleted] = useState(() => progress.loadCompleted());
  const done = completed.has(lab.id);
  const lesson = useMemo(() => getLessonContext(lab), [lab]);
  const { t, translate } = useI18n();
  const { initial, notice, lang } = useSharedLink(lab, shared);
  useLinkLanguage(lang);

  const View = lab.status === 'available' ? LAB_VIEWS[lab.id] : undefined;

  return (
    <SharedStateProvider lab={lab.id} initial={initial}>
      <article className={View ? 'lab-page is-wide' : 'lab-page'}>
        <Link to="/">{t('labPage.back')}</Link>
        <header className="lab-header">
          <div>
            <h1>
              {String(lab.order).padStart(2, '0')}. {t(`lab.${lab.id}.title`)}
            </h1>
            <p className="lab-topic">{t(`lab.${lab.id}.topic`)}</p>
          </div>
          {View && (
            <div className="lab-actions">
              <ShareButton />
              <button
                className="complete"
                disabled={done}
                onClick={() => setCompleted(completeLab(progress, lab.id))}
              >
                {t(done ? 'labPage.completed' : 'labPage.complete')}
              </button>
            </div>
          )}
        </header>
        <LessonNeeds needs={lesson.needs} completed={completed} />
        {notice && (
          <p className="notice" role="status">
            {translate(notice)}
          </p>
        )}
        {View ? (
          <>
            <Suspense fallback={<p className="muted">{t('labPage.loading')}</p>}>
              <View />
            </Suspense>
            <CheckpointPanel lab={lab.id} />
          </>
        ) : (
          <>
            <p>{t(`lab.${lab.id}.summary`)}</p>
            <p className="notice">{t('labPage.planned')}</p>
          </>
        )}
        <LessonNext lab={lab} context={lesson} completed={completed} />
      </article>
    </SharedStateProvider>
  );
}
