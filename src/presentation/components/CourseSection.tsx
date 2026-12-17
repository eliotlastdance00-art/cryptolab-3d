import { Link } from 'react-router-dom';
import { findNextUnfinished, summarizeProgress, type Course, type LabId } from '@application/index';
import { useI18n } from '../i18n';
import { labPath } from '../labs/labPath';
import { SECTION_GOALS } from '../labs/sectionGoals';
import { LabCard } from './LabCard';

/** One section of the home page, read as a short course. */
export function CourseSection({
  course: { id, labs },
  completed,
}: {
  course: Course;
  completed: ReadonlySet<LabId>;
}) {
  const { t } = useI18n();
  const goal = SECTION_GOALS[id];
  const { completed: done, total } = summarizeProgress(completed, labs);
  const next = findNextUnfinished(completed, labs);

  return (
    <section className="lab-section" aria-labelledby={`section-${id}`}>
      <h2 id={`section-${id}`}>{t(`section.${id}.title`)}</h2>
      <p>{t(`section.${id}.question`)}</p>
      {goal && <p className="section-goal">{t(goal)}</p>}
      <p className="section-progress">
        <span>{t('home.section.progress', { done, total })}</span>
        {next && (
          <Link to={labPath(next.id)}>
            {t(done === 0 ? 'home.section.start' : 'home.section.continue', {
              lab: t(`lab.${next.id}.title`),
            })}
          </Link>
        )}
      </p>
      <div className="lab-grid">
        {labs.map((lab) => (
          <LabCard key={lab.id} lab={lab} done={completed.has(lab.id)} />
        ))}
      </div>
    </section>
  );
}
