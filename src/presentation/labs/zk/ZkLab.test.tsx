import { fireEvent, render, screen } from '@testing-library/react';
import type { CaveSceneProps } from '../../scenes/CaveScene';
import ZkLab from './ZkLab';

let scene: CaveSceneProps | undefined;
vi.mock('../../scenes/CaveScene', () => ({
  default: (props: CaveSceneProps) => {
    scene = props;
    return null;
  },
}));

const result = () => screen.getByTestId('result');

describe('ZkLab: cave', () => {
  it('an honest Peggy passes every round until the cap', () => {
    render(<ZkLab />);
    expect(result()).toHaveTextContent('Peggy gowagyň girelgesinde');
    fireEvent.click(screen.getByText('▶ Bir tapgyr'));
    expect(result()).toHaveTextContent(/^✓ 1-nji tapgyr: Victor (A|B) diýdi/);
    expect(scene?.roundIndex).toBe(1);
    expect(scene?.round?.passed).toBe(true);
    fireEvent.click(screen.getByText('×10 tapgyr'));
    fireEvent.click(screen.getByText('×10 tapgyr'));
    fireEvent.click(screen.getByText('×10 tapgyr'));
    expect(screen.getByTestId('passed')).toHaveTextContent('30');
    expect(result()).toHaveTextContent('30 tapgyryň hemmesi geçildi');
    expect(screen.getByText('▶ Bir tapgyr')).toBeDisabled();
    expect(screen.getAllByText(/jadyly gapy|→/).length).toBeGreaterThan(0);
  });

  it('a cheater gets caught and the round list marks it', () => {
    render(<ZkLab />);
    fireEvent.click(screen.getByText('Aldawçy'));
    expect(screen.getByText('Aldawçy')).toHaveAttribute('aria-pressed', 'true');
    for (let i = 0; i < 40 && !screen.getByText('▶ Bir tapgyr').hasAttribute('disabled'); i++) {
      fireEvent.click(screen.getByText('▶ Bir tapgyr'));
    }
    expect(result()).toHaveTextContent(/^✗ Aldawçy tutuldy/);
    expect(screen.getByRole('list', { name: 'Tapgyrlar' }).querySelector('.is-bad')).not.toBeNull();
    fireEvent.click(screen.getByText('Täzeden'));
    expect(screen.getByTestId('passed')).toHaveTextContent('0');
  });

  it('toggles Victor’s view and sends a crowd of cheaters in', () => {
    render(<ZkLab />);
    fireEvent.click(screen.getByLabelText(/Victor-yň gözi bilen/));
    expect(scene?.victorView).toBe(true);
    fireEvent.click(screen.getByText('1024 aldawçyny gowaga goýber'));
    expect(screen.getByText('Diri galan aldawçylar (1024-den)')).toBeInTheDocument();
    expect(screen.getByText('Sütüniň üstünde saklaň')).toBeInTheDocument();
  });
});

describe('ZkLab: Schnorr', () => {
  it('an honest prover is always accepted', () => {
    render(<ZkLab />);
    fireEvent.click(screen.getByRole('tab', { name: 'Schnorr' }));
    expect(scene?.round).toBeUndefined();
    for (let i = 0; i < 5; i++) fireEvent.click(screen.getByText('▶ Tapgyr geçir'));
    expect(result()).toHaveTextContent('✓ Victor kabul etdi');
    expect(screen.getByTestId('schnorr-tally')).toHaveTextContent('5/5');
    expect(screen.getByText(/r \+ c·x mod q/)).toBeInTheDocument();
  });

  it('a cheater with a full challenge space is rejected', () => {
    render(<ZkLab />);
    fireEvent.click(screen.getByRole('tab', { name: 'Schnorr' }));
    fireEvent.click(screen.getByText('Aldawçy'));
    fireEvent.change(screen.getByLabelText('Çagyryş giňişligi'), { target: { value: 'full' } });
    for (let i = 0; i < 5; i++) fireEvent.click(screen.getByText('▶ Tapgyr geçir'));
    expect(screen.getByText(/\(çaklama\)/)).toBeInTheDocument();
    expect(screen.getByTestId('schnorr-tally')).toHaveTextContent(/^[01]\/5$/);
  });

  it('validates the secret and shows nonce-reuse extraction', () => {
    render(<ZkLab />);
    fireEvent.click(screen.getByRole('tab', { name: 'Schnorr' }));
    fireEvent.change(screen.getByLabelText('Gizlin san x'), { target: { value: '0' } });
    expect(screen.getByText('Gizlin san 1–508 aralygynda bolmaly.')).toBeInTheDocument();
    expect(screen.getByText('▶ Tapgyr geçir')).toBeDisabled();
    fireEvent.change(screen.getByLabelText('Gizlin san x'), { target: { value: '321' } });
    fireEvent.click(screen.getByText('r-i gaýtadan ulan (ýalňyşlyk)'));
    expect(screen.getByTestId('extracted')).toHaveTextContent('= 321: gizlin san ogurlandy');
  });
});
