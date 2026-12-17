import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import type { LatticeSceneProps } from '../../scenes/LatticeScene';
import type { NoiseClockSceneProps } from '../../scenes/NoiseClockScene';
import LatticeLab from './LatticeLab';

let lattice: LatticeSceneProps | undefined;
let clock: NoiseClockSceneProps | undefined;
vi.mock('../../scenes/LatticeScene', () => ({
  BASIS_COLORS: ['#5eead4', '#818cf8', '#f472b6'],
  default: (props: LatticeSceneProps) => {
    lattice = props;
    return null;
  },
}));
vi.mock('../../scenes/NoiseClockScene', () => ({
  default: (props: NoiseClockSceneProps) => {
    clock = props;
    return null;
  },
}));

describe('LatticeLab: lattice', () => {
  it('switches bases without changing the lattice, and LLL repairs a bad one', () => {
    render(<LatticeLab />, { wrapper: MemoryRouter });
    const pointCount = lattice?.points.length;
    expect(screen.getByTestId('det')).toHaveTextContent('30');
    const good = Number(screen.getByTestId('hadamard').textContent);
    fireEvent.click(screen.getByText('Erbet bazis'));
    expect(screen.getByTestId('basis-0')).toHaveTextContent('(3, 11, 3)');
    expect(screen.getByTestId('det')).toHaveTextContent('30');
    expect(Number(screen.getByTestId('hadamard').textContent)).toBeLessThan(good / 3);
    expect(lattice?.points.length).toBe(pointCount);
    fireEvent.click(screen.getByText('Garyşdyr'));
    expect(screen.getByTestId('det')).toHaveTextContent('30');
    fireEvent.click(screen.getByText('LLL'));
    expect(Number(screen.getByTestId('hadamard').textContent)).toBeGreaterThan(0.9);
    fireEvent.click(screen.getByText('Gowy bazis'));
    expect(screen.getByTestId('basis-2')).toHaveTextContent('(0, 0, 3)');
  });

  it('Babai succeeds with the good basis and re-solves the target on basis change', () => {
    render(<LatticeLab />, { wrapper: MemoryRouter });
    fireEvent.click(screen.getByText('Täze nyşana: iň ýakyn nokady tap'));
    expect(screen.getByTestId('result')).toHaveTextContent('✓ Babai iň ýakyn nokady tapdy');
    expect(lattice?.cvp?.correct).toBe(true);
    const target = lattice?.cvp?.target;
    fireEvent.click(screen.getByText('Erbet bazis'));
    expect(lattice?.cvp?.target).toEqual(target);
    expect(screen.getByTestId('result')).toHaveTextContent(/Babai/);
    let failures = 0;
    for (let i = 0; i < 15; i++) {
      fireEvent.click(screen.getByText('Täze nyşana: iň ýakyn nokady tap'));
      if (screen.getByTestId('result').textContent?.startsWith('✗')) failures++;
    }
    expect(failures).toBeGreaterThan(0);
  });
});

describe('LatticeLab: LWE', () => {
  it('encrypts and decrypts a bit, drawing d on the clock', () => {
    render(<LatticeLab />, { wrapper: MemoryRouter });
    fireEvent.click(screen.getByRole('tab', { name: 'LWE' }));
    expect(clock?.d).toBeUndefined();
    fireEvent.click(screen.getByText('bit 0'));
    fireEvent.click(screen.getByText('🔒 Şifrle we aç'));
    expect(screen.getByTestId('result')).toHaveTextContent('✓ Açyldy: bit 0');
    expect(clock?.sent).toBe(0);
    expect(clock?.q).toBe(97);
    fireEvent.click(screen.getByText('100 bit synag'));
    expect(screen.getByTestId('experiment')).toHaveTextContent('0/100 bit ýalňyş açyldy');
    fireEvent.click(screen.getByText('Hüjüm: Gauss usuly bilen s-i tap'));
    expect(screen.getByTestId('attack')).toHaveTextContent('✓ Hüjüm şowsuz');
  });

  it('no noise falls to the attack; heavy noise breaks decryption', () => {
    render(<LatticeLab />, { wrapper: MemoryRouter });
    fireEvent.click(screen.getByRole('tab', { name: 'LWE' }));
    fireEvent.change(screen.getByLabelText('Ses'), { target: { value: '0' } });
    fireEvent.click(screen.getByText('Hüjüm: Gauss usuly bilen s-i tap'));
    expect(screen.getByTestId('attack')).toHaveTextContent('tapyldy: sessiz ulgam gowşak');
    fireEvent.change(screen.getByLabelText('Ses'), { target: { value: '24' } });
    expect(screen.queryByTestId('attack')).toBeNull();
    fireEvent.click(screen.getByText('100 bit synag'));
    const errors = Number(screen.getByTestId('experiment').textContent?.split('/')[0]);
    expect(errors).toBeGreaterThan(5);
    for (let i = 0; i < 30 && !screen.queryByText(/✗ Ýalňyş açyldy/); i++) {
      fireEvent.click(screen.getByText('🔒 Şifrle we aç'));
    }
    expect(screen.getByTestId('result')).toHaveTextContent('✗ Ýalňyş açyldy');
  });
});
