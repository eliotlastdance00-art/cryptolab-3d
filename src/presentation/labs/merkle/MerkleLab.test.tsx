import { act, fireEvent, render, screen } from '@testing-library/react';
import type { TreeSceneProps } from '../../scenes/TreeScene';
import MerkleLab from './MerkleLab';

let lastScene: TreeSceneProps | undefined;
vi.mock('../../scenes/TreeScene', () => ({
  default: (props: TreeSceneProps) => {
    lastScene = props;
    return null;
  },
}));

const result = () => screen.getByTestId('result');

describe('MerkleLab', () => {
  it('starts untampered', () => {
    render(<MerkleLab />);
    expect(result()).toHaveTextContent('✓ Kök gabat gelýär');
    expect(lastScene?.nodes).toHaveLength(12);
  });

  it('marks the path to the root when a transaction is edited, then republishes', () => {
    render(<MerkleLab />);
    fireEvent.change(screen.getByLabelText('Geleşik 2'), {
      target: { value: 'Merdan → Leýli: 200 BTC' },
    });
    expect(result()).toHaveTextContent('4 düwün üýtgedi');
    expect([...lastScene!.roles.entries()]).toEqual([
      ['0:1', 'changed'],
      ['1:0', 'changed'],
      ['2:0', 'changed'],
      ['3:0', 'changed'],
    ]);
    fireEvent.click(screen.getByText('Täze köki çap et'));
    expect(result()).toHaveTextContent('✓ Kök gabat gelýär');
  });

  it('adds, removes and resets transactions', () => {
    render(<MerkleLab />);
    fireEvent.click(screen.getByText('+ Goş'));
    expect(screen.getByLabelText('Geleşik 7')).toHaveValue('Täze geleşik 7');
    fireEvent.click(screen.getByText('− Aýyr'));
    fireEvent.click(screen.getByText('− Aýyr'));
    expect(screen.queryByLabelText('Geleşik 6')).toBeNull();
    fireEvent.click(screen.getByText('Asyl ýagdaý'));
    expect(screen.getByLabelText('Geleşik 6')).toBeInTheDocument();
  });

  it('shows an inclusion proof and detects a tampered transaction', () => {
    render(<MerkleLab />);
    fireEvent.click(screen.getByRole('tab', { name: 'Subutnama' }));
    expect(result()).toHaveTextContent('✓ Çap edilen köke gabat gelýär');
    expect(screen.getAllByText(/^H\(01 ‖/)).toHaveLength(3);
    expect(lastScene?.roles.get('0:2')).toBe('selected');
    expect(lastScene?.roles.get('0:3')).toBe('sibling');
    fireEvent.change(screen.getByLabelText('Geleşik 3'), {
      target: { value: 'Leýli → Serdar: 99 BTC' },
    });
    expect(result()).toHaveTextContent('✗ Çap edilen köke gabat gelmeýär');
  });

  it('selecting a leaf in 3D switches to the proof for that leaf', () => {
    render(<MerkleLab />);
    act(() => lastScene?.onSelectLeaf?.(5));
    expect(screen.getByRole('tab', { name: 'Subutnama' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByText('Geleşik №6')).toBeInTheDocument();
  });

  it('shows validation errors', () => {
    render(<MerkleLab />);
    fireEvent.click(screen.getByText('Asyl ýagdaý'));
    for (let i = 0; i < 5; i++) fireEvent.click(screen.getByText('− Aýyr'));
    expect(screen.getByText('− Aýyr')).toBeDisabled();
  });
});
