import { lazy, Suspense, useMemo } from 'react';
import { getLabCatalog, summarizeProgress } from '@application/index';
import { useDependencies } from '../app/dependencies';
import { LabCard } from '../components/LabCard';

const HeroScene = lazy(() => import('../scenes/HeroScene'));

const PHASE_TITLES = { 1: '1-nji tapgyr: Esaslar', 2: '2-nji tapgyr: Öňdebaryjy' } as const;

export function HomePage() {
  const { progress } = useDependencies();
  const catalog = useMemo(() => getLabCatalog(), []);
  const completed = useMemo(() => progress.loadCompleted(), [progress]);
  const summary = summarizeProgress(completed, catalog.labs);

  return (
    <>
      <section className="hero">
        <div className="hero-copy">
          <h1>Blokçeýniň matematikasyny 3D-de görüň</h1>
          <p>
            Modul arifmetikadan kwantdan soňky kriptografiýa çenli: her düşünje interaktiw 3D
            laboratoriýa. Formulany ýatlamaň, ony aýlap görüň.
          </p>
          <p className="progress" data-testid="progress">
            Ösüşiňiz: {summary.completed}/{summary.total} ({summary.percent}%)
          </p>
        </div>
        <div className="hero-canvas" aria-hidden>
          <Suspense fallback={null}>
            <HeroScene />
          </Suspense>
        </div>
      </section>

      {[...catalog.byPhase].map(([phase, labs]) => (
        <section key={phase} className="phase">
          <h2>{PHASE_TITLES[phase]}</h2>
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
