import { getLabCatalog } from '@application/index';
import { SECTION_GOALS } from './sectionGoals';

it('every section on the home page says what it teaches, and no other does', () => {
  expect(Object.keys(SECTION_GOALS)).toEqual(getLabCatalog().sections.map(({ id }) => id));
});
