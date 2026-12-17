import { lazy, Suspense, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { getLabCatalog, summarizeProgress } from '@application/index';
import { useDependencies } from '../app/dependencies';
import { LabCard } from '../components/LabCard';
import { useI18n } from '../i18n';

const HeroScene = lazy(() => import('../scenes/HeroScene'));

export function HomePage() {
  const { progress } = useDependencies();
  const { t } = useI18n();
  const catalog = useMemo(() => getLabCatalog(), []);
  const completed = useMemo(() => progress.loadCompleted(), [progress]);
  const summary = summarizeProgress(completed, catalog.labs);

  return (
    <>
      <section className="hero">
        <div className="hero-copy">
          <h1>{t('home.title')}</h1>
          <p>{t('home.intro')}</p>
          <ol className="story-chapters" aria-label={t('home.story.label')}>
            <li>
              <Link to="/story/genesis" className="story-cta">
                <span className="story-cta-label">{t('home.story.cta')}</span>
                <span className="story-cta-lead">{t('home.story.lead')}</span>
              </Link>
            </li>
            <li>
              <Link to="/story/new-coins" className="story-cta">
                <span className="story-cta-label">{t('home.story.coins.cta')}</span>
                <span className="story-cta-lead">{t('home.story.coins.lead')}</span>
              </Link>
            </li>
          </ol>
          <p className="progress" data-testid="progress">
            {t('home.progress', {
              done: summary.completed,
              total: summary.total,
              percent: summary.percent,
            })}
          </p>
        </div>
        <div className="hero-canvas" aria-hidden>
          <Suspense fallback={null}>
            <HeroScene />
          </Suspense>
        </div>
      </section>

      {catalog.sections.map(({ id, labs }) => (
        <section key={id} className="lab-section" aria-labelledby={`section-${id}`}>
          <h2 id={`section-${id}`}>{t(`section.${id}.title`)}</h2>
          <p>{t(`section.${id}.question`)}</p>
          <div className="lab-grid">
            {labs.map((lab) => (
              <LabCard key={lab.id} lab={lab} done={completed.has(lab.id)} />
            ))}
          </div>
        </section>
      ))}
    </>
  );
}
