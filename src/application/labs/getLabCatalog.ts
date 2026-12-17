import { LABS, type Lab } from './catalog';
import { SECTIONS, type Section } from './Lab';

/** A section read as a short course: its labs are the lessons, in learning order. */
export interface Course {
  readonly id: Section;
  readonly labs: readonly Lab[];
}

export interface LabCatalog {
  /** Every lab, in page order. */
  readonly labs: readonly Lab[];
  /** Sections that have labs, in page order; an empty section is not shown. */
  readonly sections: readonly Course[];
}

/** Use case: list the labs by section, each section in learning order. */
export function getLabCatalog(source: readonly Lab[] = LABS): LabCatalog {
  const sections = SECTIONS.map((id) => ({
    id,
    labs: source.filter((lab) => lab.section === id).sort((a, b) => a.order - b.order),
  })).filter((section) => section.labs.length > 0);
  return { labs: sections.flatMap((section) => section.labs), sections };
}

export function findLab(id: string, source: readonly Lab[] = LABS): Lab | undefined {
  return source.find((lab) => lab.id === id);
}
