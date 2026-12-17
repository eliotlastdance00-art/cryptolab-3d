import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import type { TorusSceneProps } from '../../scenes/TorusScene';
import { DependenciesProvider } from '../../app/dependencies';
import { fakeDependencies } from '../../app/testDependencies';
import EllipticLabView from './EllipticLab';

const EllipticLab = () => (
  <DependenciesProvider value={fakeDependencies()}>
    <EllipticLabView />
  </DependenciesProvider>
);

let scene: TorusSceneProps | undefined;
vi.mock('../../scenes/TorusScene', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../scenes/TorusScene')>();
  return {
    ...actual,
    default: (props: TorusSceneProps) => {
      scene = props;
      return null;
    },
  };
});

const result = () => screen.getByTestId('result');
const tab = (name: string) => fireEvent.click(screen.getByRole('tab', { name }));

describe('EllipticLab', () => {
  it('adds two points with the chord and draws the line', () => {
    render(<EllipticLab />, { wrapper: MemoryRouter });
    expect(result()).toHaveTextContent('(5, 1) + (6, 3) = (10, 6)');
    expect(scene?.line).toEqual({ lambda: expect.any(Number), intercept: expect.any(Number) });
    expect(scene?.roles.get('10,6')).toBe('R');
    expect(scene?.labels?.map((l) => l.text)).toEqual(['−R', 'P', 'Q', 'R = P + Q']);
  });

  it('doubles a point with the tangent, and P + (−P) = 𝒪 with a vertical line', () => {
    render(<EllipticLab />, { wrapper: MemoryRouter });
    fireEvent.change(screen.getByLabelText('Q'), { target: { value: '4' } });
    expect(result()).toHaveTextContent('(5, 1) + (5, 1) = (6, 3)');
    expect(scene?.labels?.map((l) => l.text)).toContain('P = Q');
    fireEvent.change(screen.getByLabelText('Q'), { target: { value: '5' } });
    expect(result()).toHaveTextContent('= 𝒪');
    expect(scene?.line).toEqual({ verticalX: 5 });
  });

  it('switches between flat and torus views', () => {
    render(<EllipticLab />, { wrapper: MemoryRouter });
    expect(scene?.view).toBe('torus');
    fireEvent.click(screen.getByText('Tekiz 𝔽ₚ × 𝔽ₚ'));
    expect(scene?.view).toBe('flat');
    fireEvent.click(screen.getByText('Torus'));
    expect(scene?.view).toBe('torus');
  });

  it('shows the point count and changes curve', () => {
    render(<EllipticLab />, { wrapper: MemoryRouter });
    tab('Nokatlar');
    expect(result()).toHaveTextContent('19 nokat');
    fireEvent.change(screen.getByLabelText('Egri'), { target: { value: 'mini-secp-97' } });
    expect(result()).toHaveTextContent('79 nokat');
    expect(scene?.points).toHaveLength(78);
    expect(scene?.p).toBe(97);
  });

  it('walks k·G and reaches 𝒪 at the group order', () => {
    render(<EllipticLab />, { wrapper: MemoryRouter });
    tab('k·P');
    expect(result()).toHaveTextContent('5·G =');
    expect(scene?.orbit).toHaveLength(5);
    fireEvent.change(screen.getByLabelText('k'), { target: { value: '19' } });
    expect(result()).toHaveTextContent('19·G = 𝒪');
  });

  it('steps through double-and-add, moving the current point on the curve', () => {
    render(<EllipticLab />, { wrapper: MemoryRouter });
    tab('k·P');
    const current = () => scene?.labels?.find((l) => l.role === 'current')?.text;
    expect(current()).toBe('5·G'); // starts on the result
    fireEvent.click(screen.getByLabelText('Başyna'));
    expect(current()).toBeUndefined(); // the accumulator starts at 𝒪
    fireEvent.click(screen.getByLabelText('Indiki ädim'));
    fireEvent.click(screen.getByLabelText('Indiki ädim'));
    expect(current()).toBe('1·G');
    expect(screen.getByTestId('scalar-steps').querySelector('.is-current')).toHaveTextContent(
      'bit 1: +G → 1·G',
    );
    expect(screen.getByLabelText('Jemleýji nokat')).toHaveTextContent('scalar1');
    fireEvent.change(screen.getByLabelText('k'), { target: { value: '6' } });
    expect(current()).toBe('6·G'); // a new k restarts on its result
  });

  it('signs and verifies with toy ECDSA, rejecting a tampered message', () => {
    render(<EllipticLab />, { wrapper: MemoryRouter });
    tab('ECDSA');
    expect(result()).toHaveTextContent('✓ dogry');
    expect(scene?.labels?.map((l) => l.text)).toEqual(
      expect.arrayContaining(['G', 'Q = d·G', 'R = k·G']),
    );
    fireEvent.change(screen.getByLabelText('Barlanýan habar'), {
      target: { value: 'Aýna → Merdan: 50 BTC' },
    });
    expect(result()).toHaveTextContent('✗ nädogry');
  });

  it('validates the private key', () => {
    render(<EllipticLab />, { wrapper: MemoryRouter });
    tab('ECDSA');
    fireEvent.change(screen.getByLabelText('Gizlin açar d'), { target: { value: '0' } });
    expect(screen.getByRole('alert')).toHaveTextContent('Gizlin açar d');
  });
});

describe('EllipticLab challenge', () => {
  it('is met when k·G reaches 𝒪', () => {
    render(<EllipticLab />, { wrapper: MemoryRouter });
    tab('k·P');
    expect(screen.getByTestId('challenge')).not.toHaveClass('is-met');
    fireEvent.change(screen.getByLabelText('k'), { target: { value: '19' } });
    expect(screen.getByTestId('challenge')).toHaveClass('is-met');
  });
});
