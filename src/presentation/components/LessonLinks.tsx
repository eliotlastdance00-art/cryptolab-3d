import { Link } from 'react-router-dom';
import { findNextUnfinished, type Lab, type LabId, type LessonContext } from '@application/index';
import { useI18n } from '../i18n';
import { labPath } from '../labs/labPath';
import { SECTION_GOALS } from '../labs/sectionGoals';
import { LabLink } from './LabLink';

type Completed = ReadonlySet<LabId>;

/** The labs this one builds on. Advice, not a lock: the lab opens either way. */
export function LessonNeeds({ needs, completed }: { needs: readonly Lab[]; completed: Completed }) {
  const { t } = useI18n();
  if (needs.length === 0) return null;
  return (
    <div className="lesson-needs">
      <span id="lesson-needs">{t('lesson.needs')}</span>
      <ul aria-labelledby="lesson-needs">
        {needs.map(({ id }) => (
          <li key={id}>
            <LabLink id={id} />
            {completed.has(id) && <span className="lesson-done">{t('labPage.completed')}</span>}
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Where to go after this lab: the next lesson, or the end of the section. */
export function LessonNext({
  lab,
  context: { course, otherCourses, next },
  completed,
}: {
  lab: Lab;
  context: LessonContext;
  completed: Completed;
}) {
  const { t } = useI18n();
  if (next)
    return (
      <nav className="lesson-next" aria-label={t(`section.${course.id}.title`)}>
        <Link to={labPath(next.id)} className="lesson-next-link">
          {t('lesson.next', { lab: t(`lab.${next.id}.title`) })}
        </Link>
      </nav>
    );

  const goal = SECTION_GOALS[course.id];
  const left = findNextUnfinished(
    completed,
    course.labs.filter(({ id }) => id !== lab.id),
  );
  return (
    <nav className="lesson-next" aria-labelledby="lesson-last">
      <h2 id="lesson-last">{t('lesson.last')}</h2>
      {goal && <p>{t(goal)}</p>}
      {left && (
        <Link to={labPath(left.id)} className="lesson-next-link">
          {t('lesson.left', { lab: t(`lab.${left.id}.title`) })}
        </Link>
      )}
      <p id="lesson-others">{t('lesson.others')}</p>
      <ul aria-labelledby="lesson-others">
        {otherCourses.map(({ id, labs }) => {
          const start = findNextUnfinished(completed, labs) ?? labs[0];
          return (
            start && (
              <li key={id}>
                {t(`section.${id}.title`)}: <LabLink id={start.id} />
              </li>
            )
          );
        })}
      </ul>
    </nav>
  );
}
