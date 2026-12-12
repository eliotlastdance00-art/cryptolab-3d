import { fireEvent, render, screen } from '@testing-library/react';
import ModularArithmeticLab from './ModularArithmeticLab';

vi.mock('../../scenes/ClockScene', () => ({ default: () => null }));

const result = () => screen.getByTestId('result');

describe('ModularArithmeticLab', () => {
  it('reduces a number modulo n and updates live', () => {
    render(<ModularArithmeticLab />);
    expect(result()).toHaveTextContent('17 = 1 · 12 + 5');
    fireEvent.change(screen.getByLabelText('San a'), { target: { value: '-3' } });
    expect(result()).toHaveTextContent('-3 = (-1) · 12 + 9');
  });

  it('shows a validation error for non-integers', () => {
    render(<ModularArithmeticLab />);
    fireEvent.change(screen.getByLabelText('San a'), { target: { value: '1.5' } });
    expect(screen.getByRole('alert')).toHaveTextContent('bitin san');
  });

  it('steps through square-and-multiply', () => {
    render(<ModularArithmeticLab />);
    fireEvent.click(screen.getByRole('tab', { name: 'bᵉ mod n' }));
    expect(result()).toHaveTextContent('313 mod 12 = 3');
    expect(screen.getByText('1 / 8')).toBeInTheDocument();
    fireEvent.click(screen.getByText('Indiki →'));
    expect(screen.getByText('2 / 8')).toBeInTheDocument();
    fireEvent.click(screen.getByText('Ahyry'));
    expect(screen.getByText('8 / 8')).toBeInTheDocument();
    expect(screen.getByText('Indiki →')).toBeDisabled();
  });

  it('resets the stepper when the modulus changes', () => {
    render(<ModularArithmeticLab />);
    fireEvent.click(screen.getByRole('tab', { name: 'bᵉ mod n' }));
    fireEvent.click(screen.getByText('Ahyry'));
    fireEvent.change(screen.getByLabelText('Modul n'), { target: { value: '7' } });
    expect(screen.getByText('1 / 8')).toBeInTheDocument();
  });

  it('finds inverses and explains when none exists', () => {
    render(<ModularArithmeticLab />);
    fireEvent.click(screen.getByRole('tab', { name: 'a⁻¹ mod n' }));
    expect(result()).toHaveTextContent('5⁻¹ ≡ 5 (mod 12)');
    fireEvent.change(screen.getByLabelText('San a'), { target: { value: '4' } });
    expect(result()).toHaveTextContent('4⁻¹ mod 12 ýok');
  });
});
