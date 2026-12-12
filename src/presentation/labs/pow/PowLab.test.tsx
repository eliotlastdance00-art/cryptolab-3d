import { act, fireEvent, render, screen } from '@testing-library/react';
import type { ComponentProps } from 'react';
import type ChainSceneType from '../../scenes/ChainScene';
import type HashPyramidSceneType from '../../scenes/HashPyramidScene';
import PowLab from './PowLab';

type ChainProps = ComponentProps<typeof ChainSceneType>;
type PyramidProps = ComponentProps<typeof HashPyramidSceneType>;
let chainScene: ChainProps | undefined;
let pyramid: PyramidProps | undefined;
vi.mock('../../scenes/ChainScene', () => ({
  default: (props: ChainProps) => {
    chainScene = props;
    return null;
  },
}));
vi.mock('../../scenes/HashPyramidScene', () => ({
  default: (props: PyramidProps) => {
    pyramid = props;
    return null;
  },
}));

const result = () => screen.getByTestId('result');

describe('PowLab', () => {
  afterEach(() => vi.useRealTimers());

  it('mines an easy block frame by frame until the target is met', () => {
    vi.useFakeTimers({ toFake: ['requestAnimationFrame', 'cancelAnimationFrame'] });
    render(<PowLab />);
    expect(result()).toHaveTextContent('Taýýar');
    fireEvent.change(screen.getByLabelText('Kynlyk'), { target: { value: '4' } });
    expect(pyramid?.bits).toBe(4);
    fireEvent.click(screen.getByText('▶ Mining başlat'));
    for (let i = 0; i < 10; i++) act(() => vi.advanceTimersByTime(20));
    expect(result()).toHaveTextContent(/✓ Tapyldy: nonce = \d+/);
    expect(pyramid?.found).toBe(true);
    expect(pyramid?.darts.length).toBeGreaterThan(0);
    expect(screen.getByText('▶ Mining başlat')).toBeDisabled();
    fireEvent.click(screen.getByText('Täzeden'));
    expect(result()).toHaveTextContent('Taýýar');
  });

  it('pauses mining and restarts when the data changes', () => {
    vi.useFakeTimers({ toFake: ['requestAnimationFrame', 'cancelAnimationFrame'] });
    render(<PowLab />);
    fireEvent.change(screen.getByLabelText('Kynlyk'), { target: { value: '24' } });
    fireEvent.click(screen.getByText('▶ Mining başlat'));
    act(() => vi.advanceTimersByTime(20));
    expect(result()).toHaveTextContent('Gözlenýär…');
    expect(screen.getByText(/H\/s$/).textContent).not.toBe('0 H/s');
    fireEvent.click(screen.getByText('❚❚ Sakla'));
    expect(Number(screen.getByTestId('attempts').textContent?.replace(/\s/g, ''))).toBeGreaterThan(
      0,
    );
    fireEvent.change(screen.getByLabelText('Blogyň maglumaty'), { target: { value: 'Täze' } });
    expect(screen.getByTestId('attempts')).toHaveTextContent('0');
  });

  it('breaks the chain when a block is edited and repairs it by re-mining', () => {
    render(<PowLab />);
    fireEvent.click(screen.getByRole('tab', { name: 'Zynjyr' }));
    expect(result()).toHaveTextContent('✓ Zynjyr dogry');
    expect(chainScene?.blocks).toHaveLength(4);
    fireEvent.change(screen.getByLabelText('Blok 1'), { target: { value: 'Galp' } });
    expect(result()).toHaveTextContent('✗ 3 blok döwük');
    for (const i of [1, 2, 3]) {
      act(() => chainScene?.onSelect(i));
      fireEvent.click(screen.getByText(`Blok #${i}-i gaýtadan mine et`));
    }
    expect(result()).toHaveTextContent('✓ Zynjyr dogry');
    fireEvent.change(screen.getByLabelText('Blok 2'), { target: { value: 'X' } });
    fireEvent.click(screen.getByText('Asyl ýagdaý'));
    expect(result()).toHaveTextContent('✓ Zynjyr dogry');
  });

  it('runs the probability experiment and draws a histogram', () => {
    render(<PowLab />);
    fireEvent.click(screen.getByRole('tab', { name: 'Ähtimallyk' }));
    fireEvent.change(screen.getByLabelText('Synagyň kynlygy'), { target: { value: '5' } });
    fireEvent.click(screen.getByText('300 blok mine et'));
    expect(result()).toHaveTextContent(/Ortaça [\d.]+ \(nazaryýet 32\)/);
    expect(screen.getByTestId('histogram-readout')).toHaveTextContent('Sütüniň üstünde saklaň');
    expect(pyramid?.darts).toEqual([]);
  });
});
