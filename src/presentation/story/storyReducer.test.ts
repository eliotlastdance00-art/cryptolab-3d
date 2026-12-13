import { initialStory, storyReducer as reduce } from './storyReducer';

describe('storyReducer', () => {
  it('remembers completed actions and keeps the state when repeated', () => {
    const s = reduce(initialStory(), { type: 'complete', action: 'assemble' });
    expect(s.done.has('assemble')).toBe(true);
    expect(reduce(s, { type: 'complete', action: 'assemble' })).toBe(s);
  });

  it('switches the explanation layer and keeps what was done', () => {
    const s = reduce(reduce(initialStory(), { type: 'complete', action: 'decode' }), {
      type: 'layer',
      layer: 'code',
    });
    expect(s.layer).toBe('code');
    expect(s.done.has('decode')).toBe(true);
  });
});
