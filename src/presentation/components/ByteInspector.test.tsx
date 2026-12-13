import { act, fireEvent, render, screen } from '@testing-library/react';
import { HEADER_PRESETS, inspectHeader, type InspectedField } from '@application/index';
import { ByteInspector } from './ByteInspector';

const genesis = inspectHeader(HEADER_PRESETS[0]!.hex);
const fields = (genesis.ok ? genesis.value.fields : []) as InspectedField[];

function renderInspector(active: string | null = null, onActive = vi.fn()) {
  render(<ByteInspector fields={fields} active={active} onActive={onActive} label="Sözbaşy" />);
  return onActive;
}

describe('ByteInspector', () => {
  it('labels every field with a number and its bytes (not colour alone)', () => {
    renderInspector();
    expect(screen.getByLabelText('1. Wersiýa: 01000000')).toBeInTheDocument();
    expect(screen.getByLabelText(/^6\. Nonce: 1dac2b7c$/)).toBeInTheDocument();
    expect(screen.getByText(/2009-01-03 18:15:05 UTC/)).toBeInTheDocument();
  });

  it('reports hover and keyboard focus on bytes and legend rows', () => {
    const onActive = renderInspector();
    const merkle = screen.getByLabelText(/^3\. Merkle kök/);
    fireEvent.mouseEnter(merkle);
    expect(onActive).toHaveBeenLastCalledWith('merkleRoot');
    fireEvent.mouseLeave(merkle);
    expect(onActive).toHaveBeenLastCalledWith(null);
    fireEvent.focus(screen.getByLabelText(/^4\. Wagt/));
    expect(onActive).toHaveBeenLastCalledWith('time');
    fireEvent.mouseEnter(screen.getByText('Nonce').closest('li')!);
    expect(onActive).toHaveBeenLastCalledWith('nonce');
  });

  it('marks the active field', () => {
    renderInspector('bits');
    expect(screen.getByLabelText(/^5\. Kynlyk/)).toHaveClass('is-active');
  });

  it('switches hashes between internal and explorer order', () => {
    renderInspector();
    expect(screen.getByLabelText(/^3\. Merkle kök: 3ba3edfd/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Explorer tertibi' }));
    expect(screen.getByLabelText(/^3\. Merkle kök: 4a5e1e4b/)).toBeInTheDocument();
    expect(screen.getAllByText(/tersine öwrüldi/)).toHaveLength(2);
    expect(screen.getByLabelText('1. Wersiýa: 01000000')).toBeInTheDocument();
  });

  it('copies the wire-order hex', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.assign(navigator, { clipboard: { writeText } });
    renderInspector();
    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Hex göçür' })));
    expect(writeText).toHaveBeenCalledWith(HEADER_PRESETS[0]!.hex);
    expect(screen.getByRole('button', { name: '✓ Göçürildi' })).toBeInTheDocument();
  });

  it('stays quiet when the clipboard is unavailable', async () => {
    Object.assign(navigator, {
      clipboard: { writeText: vi.fn().mockRejectedValue(new Error('no')) },
    });
    renderInspector();
    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Hex göçür' })));
    expect(screen.getByRole('button', { name: 'Hex göçür' })).toBeInTheDocument();
  });
});
