import { stepperReducer, type StepperState } from './stepperReducer';

const s0: StepperState = { index: 0, playing: false, speed: 8, key: 'k' };
const at = (index: number, playing = false): StepperState => ({ ...s0, index, playing });

describe('stepperReducer', () => {
  it('steps forward and back within bounds', () => {
    expect(stepperReducer(at(0), { type: 'next', total: 3 }).index).toBe(1);
    expect(stepperReducer(at(2), { type: 'next', total: 3 }).index).toBe(2);
    expect(stepperReducer(at(1), { type: 'prev' }).index).toBe(0);
    expect(stepperReducer(at(0), { type: 'prev' }).index).toBe(0);
  });

  it('jumps to the ends and seeks with clamping', () => {
    expect(stepperReducer(at(1, true), { type: 'first' })).toEqual(at(0));
    expect(stepperReducer(at(0), { type: 'last', total: 5 }).index).toBe(4);
    expect(stepperReducer(at(0), { type: 'seek', index: 99, total: 5 }).index).toBe(4);
    expect(stepperReducer(at(3), { type: 'seek', index: -1, total: 5 }).index).toBe(0);
  });

  it('any manual move pauses playback', () => {
    expect(stepperReducer(at(1, true), { type: 'next', total: 5 }).playing).toBe(false);
    expect(stepperReducer(at(1, true), { type: 'pause' }).playing).toBe(false);
    const paused = at(1);
    expect(stepperReducer(paused, { type: 'pause' })).toBe(paused);
  });

  it('toggles play, restarting from the beginning at the end', () => {
    expect(stepperReducer(at(2), { type: 'toggle', total: 5 })).toEqual(at(2, true));
    expect(stepperReducer(at(4), { type: 'toggle', total: 5 })).toEqual(at(0, true));
    expect(stepperReducer(at(2, true), { type: 'toggle', total: 5 }).playing).toBe(false);
    expect(stepperReducer(at(0), { type: 'toggle', total: 1 }).playing).toBe(false);
  });

  it('ticks forward while playing and stops on the last step', () => {
    expect(stepperReducer(at(1, true), { type: 'tick', total: 4 })).toEqual(at(2, true));
    expect(stepperReducer(at(2, true), { type: 'tick', total: 4 })).toEqual(at(3, false));
    const paused = at(1);
    expect(stepperReducer(paused, { type: 'tick', total: 4 })).toBe(paused);
  });

  it('changes speed and resets for a new trace', () => {
    expect(stepperReducer(s0, { type: 'speed', speed: 2 }).speed).toBe(2);
    expect(stepperReducer(at(3, true), { type: 'reset', key: 'n', index: 7 })).toEqual({
      ...s0,
      key: 'n',
      index: 7,
    });
  });
});
