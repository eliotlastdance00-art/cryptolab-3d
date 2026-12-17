import { covered, fitDistance, isTall, openFrame } from './framing';

const DESKTOP = { width: 1440, height: 710 };
const PHONE = { width: 390, height: 472 };

describe('framing', () => {
  it('leaves out the panel and the timeline on wide screens only', () => {
    expect(covered(PHONE)).toEqual({ left: 0, bottom: 0 });
    expect(openFrame(PHONE)).toEqual(PHONE);
    expect(openFrame(DESKTOP)).toEqual({ width: 960, height: 626 });
  });

  it('stacks on a phone and beside the panel on a small tablet', () => {
    expect(isTall(PHONE)).toBe(true);
    expect(isTall({ width: 900, height: 700 })).toBe(true);
    expect(isTall(DESKTOP)).toBe(false);
  });

  it.each([DESKTOP, PHONE, { width: 320, height: 358 }])('fits the subject in %o', (stage) => {
    const subject = { width: 6, height: 4 };
    const d = fitDistance(subject, stage, 42);
    const pixelsPerUnit = stage.height / (2 * d * Math.tan((21 * Math.PI) / 180));
    const open = openFrame(stage);
    expect(subject.width * pixelsPerUnit).toBeLessThanOrEqual(open.width + 1e-6);
    expect(subject.height * pixelsPerUnit).toBeLessThanOrEqual(open.height + 1e-6);
  });
});
