import { act, fireEvent, render, screen } from '@testing-library/react';
import { StepThrough } from './StepThrough';
import { useStepper, type StepperOptions } from './useStepper';

function Harness({ total = 5, ...options }: StepperOptions & { total?: number }) {
  const stepper = useStepper(total, options);
  return (
    <StepThrough
      stepper={stepper}
      scrubLabel="Ädim"
      caption={`ädim ${stepper.index}`}
      announcement={`ädim ${stepper.index}`}
    />
  );
}

const group = () => screen.getByRole('group', { name: 'Ädim: ädim-ädim' });
const scrub = () => screen.getByLabelText('Ädim');
const live = () => document.querySelector('[aria-live="polite"]');

describe('StepThrough', () => {
  it('starts on the last step and announces it', () => {
    render(<Harness />);
    expect(scrub()).toHaveValue('4');
    expect(screen.getByText('5 / 5')).toBeInTheDocument();
    expect(live()).toHaveTextContent('ädim 4');
    expect(screen.getByLabelText('Indiki ädim')).toBeDisabled();
  });

  it('steps with the buttons', () => {
    render(<Harness initial="first" />);
    fireEvent.click(screen.getByLabelText('Indiki ädim'));
    fireEvent.click(screen.getByLabelText('Indiki ädim'));
    expect(scrub()).toHaveValue('2');
    fireEvent.click(screen.getByLabelText('Öňki ädim'));
    expect(scrub()).toHaveValue('1');
    fireEvent.click(screen.getByLabelText('Soňuna'));
    expect(scrub()).toHaveValue('4');
    fireEvent.click(screen.getByLabelText('Başyna'));
    expect(scrub()).toHaveValue('0');
  });

  it('supports ←/→, Home/End and Space on the group', () => {
    vi.useFakeTimers();
    render(<Harness initial="first" />);
    fireEvent.keyDown(group(), { key: 'ArrowRight' });
    fireEvent.keyDown(group(), { key: 'ArrowRight' });
    fireEvent.keyDown(group(), { key: 'ArrowLeft' });
    expect(scrub()).toHaveValue('1');
    fireEvent.keyDown(group(), { key: 'End' });
    expect(scrub()).toHaveValue('4');
    fireEvent.keyDown(group(), { key: 'Home' });
    expect(scrub()).toHaveValue('0');
    fireEvent.keyDown(group(), { key: ' ' });
    expect(screen.getByText('❚❚ Sakla')).toBeInTheDocument();
    expect(live()).toHaveTextContent(''); // silent while playing
    act(() => vi.advanceTimersByTime(125 * 10));
    expect(scrub()).toHaveValue('4');
    expect(screen.getByText('▶ Oýnat')).toBeInTheDocument();
    vi.useRealTimers();
  });

  it('leaves keys alone when a native control has focus', () => {
    render(<Harness initial="first" />);
    fireEvent.keyDown(scrub(), { key: 'ArrowRight' });
    fireEvent.keyDown(screen.getByRole('combobox'), { key: 'End' });
    expect(scrub()).toHaveValue('0');
  });

  it('plays faster at a higher speed and seeks with the scrubber', () => {
    vi.useFakeTimers();
    render(<Harness initial="first" total={40} />);
    fireEvent.change(screen.getByRole('combobox'), { target: { value: '16' } });
    fireEvent.click(screen.getByText('▶ Oýnat'));
    act(() => vi.advanceTimersByTime(1000));
    expect(Number((scrub() as HTMLInputElement).value)).toBeGreaterThanOrEqual(15);
    fireEvent.change(scrub(), { target: { value: '7' } });
    expect(scrub()).toHaveValue('7');
    expect(screen.getByText('▶ Oýnat')).toBeInTheDocument();
    vi.useRealTimers();
  });

  it('caps playback at one step per second under prefers-reduced-motion', () => {
    const original = window.matchMedia;
    window.matchMedia = ((query: string) => ({
      matches: query.includes('reduce'),
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
    })) as unknown as typeof window.matchMedia;
    vi.useFakeTimers();
    render(<Harness initial="first" />);
    expect(screen.getByText(/sekuntda bir ädim/)).toBeInTheDocument();
    fireEvent.click(screen.getByText('▶ Oýnat'));
    act(() => vi.advanceTimersByTime(999));
    expect(scrub()).toHaveValue('0');
    act(() => vi.advanceTimersByTime(1));
    expect(scrub()).toHaveValue('1');
    vi.useRealTimers();
    window.matchMedia = original;
  });

  it('restarts on the new trace when the reset key changes', () => {
    const { rerender } = render(<Harness resetKey="a" initial="first" />);
    fireEvent.click(screen.getByLabelText('Indiki ädim'));
    rerender(<Harness resetKey="b" total={3} />);
    expect(scrub()).toHaveValue('2');
  });
});
