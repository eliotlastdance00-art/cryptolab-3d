import { act, fireEvent, render, screen } from '@testing-library/react';
import { exploreAttack } from '@application/index';
import type { RaceSceneProps } from '../../scenes/RaceScene';
import ConsensusLab from './ConsensusLab';

let scene: RaceSceneProps | undefined;
vi.mock('../../scenes/RaceScene', () => ({
  default: (props: RaceSceneProps) => {
    scene = props;
    return null;
  },
}));

const result = () => screen.getByTestId('result');

describe('ConsensusLab', () => {
  afterEach(() => vi.useRealTimers());

  it('steps a race block by block until someone wins', () => {
    render(<ConsensusLab />);
    expect(result()).toHaveTextContent('Satyjy garaşýar: 0/2 tassyklama');
    for (let i = 0; i < 200 && !screen.queryByText('↻ Täze hüjüm'); i++) {
      fireEvent.click(screen.getByText('+1 blok'));
    }
    expect(result()).toHaveTextContent(/✗ Iki gezek harçlandy|✓ Dogruçyl zynjyr ýeňdi/);
    expect(screen.getByTestId('tally')).toHaveTextContent(/^(1 ýeňiş \/ 0|0 ýeňiş \/ 1) ýeňliş$/);
    expect(scene?.blocks.length).toBeGreaterThan(0);
    expect(scene?.outcome).not.toBe('running');
    expect(screen.getByText('+1 blok')).toBeDisabled();
  });

  it('plays races automatically and starts a fresh one on demand', () => {
    vi.useFakeTimers();
    render(<ConsensusLab />);
    fireEvent.click(screen.getByText('▶ Hüjüme başla'));
    expect(screen.getByText('❚❚ Sakla')).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(380 * 300));
    expect(screen.getByText('↻ Täze hüjüm')).toBeInTheDocument();
    fireEvent.click(screen.getByText('↻ Täze hüjüm'));
    expect(scene?.blocks).toEqual([]);
    expect(screen.getByText('❚❚ Sakla')).toBeInTheDocument();
    fireEvent.click(screen.getByText('❚❚ Sakla'));
    expect(screen.getByText('▶ Hüjüme başla')).toBeInTheDocument();
  });

  it('resets when q or z changes; zero confirmations is an instant double spend', () => {
    render(<ConsensusLab />);
    fireEvent.change(screen.getByLabelText('Tassyklama'), { target: { value: '0' } });
    expect(result()).toHaveTextContent('✗ Iki gezek harçlandy');
    expect(screen.getByTestId('exact')).toHaveTextContent('100%');
    fireEvent.change(screen.getByLabelText('Tassyklama'), { target: { value: '6' } });
    fireEvent.change(screen.getByLabelText('Hüjümçiniň paýy'), { target: { value: '0.1' } });
    expect(scene?.z).toBe(6);
    expect(screen.getByText(/q = 10%/)).toBeInTheDocument();
    expect(screen.getByTestId('tally')).toHaveTextContent('0 ýeňiş / 0 ýeňliş');
  });

  it('charts the probability, simulates attacks and flags a majority attacker', () => {
    render(<ConsensusLab />);
    fireEvent.click(screen.getByRole('tab', { name: 'Ähtimallyk' }));
    const expected = exploreAttack(0.3, 2);
    if (!expected.ok) throw new Error(expected.error);
    expect(screen.getByTestId('safe')).toHaveTextContent(
      `${expected.value.safeConfirmations} tassyklama`,
    );
    expect(screen.getByTestId('attack-readout')).toHaveTextContent(/^z = 2: takyk/);
    const column = document.querySelector('rect[data-z="7"]')!;
    fireEvent.pointerEnter(column);
    expect(screen.getByTestId('attack-readout')).toHaveTextContent(/^z = 7: takyk/);
    fireEvent.pointerLeave(column);
    expect(screen.getByTestId('attack-readout')).toHaveTextContent(/^z = 2/);
    fireEvent.click(screen.getByText('2000 hüjümi simulirle'));
    expect(result()).toHaveTextContent(/Simulýasiýa: [\d.]+% \(\d+\/2000\)/);
    expect(screen.getAllByRole('row').length).toBeGreaterThan(8);

    fireEvent.change(screen.getByLabelText('Hüjümçiniň paýy'), { target: { value: '0.55' } });
    expect(screen.getByTestId('safe')).toHaveTextContent('hiç haçan (51%)');
    expect(screen.getByText(/köplük hüjümçide/)).toBeInTheDocument();
    expect(screen.queryByTestId('result')).toBeNull();
  });
});
