import { fireEvent, render, screen } from '@testing-library/react';
import { DiffusionChart } from './DiffusionChart';

const distances = Array.from({ length: 65 }, (_, r) => Math.min(r * 8, 128));

describe('DiffusionChart', () => {
  it('reads out the current round by default', () => {
    render(<DiffusionChart distances={distances} current={4} />);
    expect(screen.getByTestId('chart-readout')).toHaveTextContent('Raund 4: 32 / 256');
  });

  it('follows the pointer and resets on leave', () => {
    const { container } = render(<DiffusionChart distances={distances} current={4} />);
    const hit = container.querySelector('rect')!;
    hit.getBoundingClientRect = () => ({ left: 0, width: 340 }) as DOMRect;
    fireEvent.pointerMove(hit, { clientX: 340 });
    expect(screen.getByTestId('chart-readout')).toHaveTextContent('Raund 64: 128');
    fireEvent.pointerLeave(hit);
    expect(screen.getByTestId('chart-readout')).toHaveTextContent('Raund 4:');
  });

  it('offers a table view of every round', () => {
    render(<DiffusionChart distances={distances} current={0} />);
    expect(screen.getAllByRole('row')).toHaveLength(66);
  });
});
