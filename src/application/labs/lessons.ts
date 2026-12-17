import { LABS, labById, type Lab, type LabId } from './catalog';
import { getLabCatalog, type Course } from './getLabCatalog';

export interface LessonContext {
  /** The section this lab belongs to. */
  readonly course: Course;
  /** The other sections, for a learner who reached the end of this one. */
  readonly otherCourses: readonly Course[];
  /** Labs whose ideas this one uses. */
  readonly needs: readonly Lab[];
  /** The next lab of the section that can be opened; none after the last one. */
  readonly next: Lab | undefined;
}

const isOpen = (lab: Lab): boolean => lab.status === 'available';

/** Use case: what a lab builds on and what comes after it. */
export function getLessonContext(lab: Lab, source: readonly Lab[] = LABS): LessonContext {
  const { sections } = getLabCatalog(source);
  const labs = sections.find(({ id }) => id === lab.section)?.labs ?? [];
  return {
    course: { id: lab.section, labs },
    otherCourses: sections.filter(({ id }) => id !== lab.section),
    needs: lab.needs.map(labById),
    next: labs.find((other) => other.order > lab.order && isOpen(other)),
  };
}

/** Use case: where to go in a section: its first unfinished lab, or none when all are done. */
export function findNextUnfinished(
  completed: ReadonlySet<LabId>,
  labs: readonly Lab[],
): Lab | undefined {
  return labs.find((lab) => isOpen(lab) && !completed.has(lab.id));
}
