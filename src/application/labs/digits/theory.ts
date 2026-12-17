import type { ClaimStatus } from '../../claims/Claim';
import type { Source } from '../../shared/Source';

/** "Every run of digits occurs in π": it would follow if π were normal, which nobody has proved. */
export const EVERY_RUN_STATUS: ClaimStatus & { readonly kind: 'conjecture' } = {
  kind: 'conjecture',
  source: {
    label: 'Wikipedia · Normal number',
    url: 'https://en.wikipedia.org/wiki/Normal_number',
  },
};

export const DIGIT_SOURCES: Readonly<
  Record<'history' | 'machin' | 'rounding' | 'digits' | 'jpl', Source>
> = {
  history: {
    label: 'MacTutor · Pi through the ages',
    url: 'https://mathshistory.st-andrews.ac.uk/HistTopics/Pi_through_the_ages/',
  },
  machin: {
    label: 'MathWorld · Machin-like formulas',
    url: 'https://mathworld.wolfram.com/Machin-LikeFormulas.html',
  },
  rounding: {
    label: 'Wikipedia · Catastrophic cancellation',
    url: 'https://en.wikipedia.org/wiki/Catastrophic_cancellation',
  },
  digits: { label: 'OEIS A000796', url: 'https://oeis.org/A000796' },
  jpl: {
    label: 'NASA JPL · How many decimals of pi do we really need?',
    url: 'https://www.jpl.nasa.gov/edu/news/how-many-decimals-of-pi-do-we-really-need/',
  },
};
