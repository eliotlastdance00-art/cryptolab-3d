import { act, fireEvent, render, screen } from '@testing-library/react';
import type { HashVerifier } from '@application/index';
import { DependenciesProvider } from '../../app/dependencies';
import { fakeDependencies } from '../../app/testDependencies';
import HashingLab from './HashingLab';

vi.mock('../../scenes/BitGridScene', () => ({ default: () => null }));

const nodeVerifier: HashVerifier = {
  sha256: async (m) => new Uint8Array(await crypto.subtle.digest('SHA-256', m as BufferSource)),
};

function renderLab(verifier?: HashVerifier) {
  return render(
    <DependenciesProvider value={fakeDependencies(verifier ? { hashVerifier: verifier } : {})}>
      <HashingLab />
    </DependenciesProvider>,
  );
}

describe('HashingLab', () => {
  it('shows how many digest bits changed between the two messages', () => {
    renderLab();
    expect(screen.getByTestId('result')).toHaveTextContent(/\d+ \/ 256 bit üýtgedi/);
  });

  it('shows zero difference when both messages are equal', () => {
    renderLab();
    fireEvent.change(screen.getByLabelText('Habar B'), { target: { value: 'Salam, blokçeýn!' } });
    expect(screen.getByTestId('result')).toHaveTextContent('0 / 256 bit üýtgedi (0%)');
  });

  it('tweaks one character of A into B', () => {
    renderLab();
    fireEvent.change(screen.getByLabelText('Habar A'), { target: { value: 'abc' } });
    fireEvent.click(screen.getByText(/soňky harpy üýtgedilen/));
    expect(screen.getByLabelText('Habar B')).toHaveValue('abd');
  });

  it('scrubs rounds: round 0 has no difference', () => {
    renderLab();
    fireEvent.change(screen.getByLabelText('Raund'), { target: { value: '0' } });
    expect(screen.getByTestId('chart-readout')).toHaveTextContent('Raund 0: 0 / 256');
  });

  it('confirms the digest against the platform SHA-256', async () => {
    renderLab(nodeVerifier);
    expect(await screen.findByTestId('verify')).toHaveTextContent('gabat gelýär');
  });

  it('plays through the rounds', () => {
    vi.useFakeTimers();
    renderLab();
    fireEvent.click(screen.getByText('▶ Raundlary oýnat'));
    act(() => vi.advanceTimersByTime(120 * 3));
    expect(screen.getByTestId('chart-readout')).toHaveTextContent('Raund 3:');
    fireEvent.click(screen.getByText('❚❚ Sakla'));
    vi.useRealTimers();
  });

  it('explains when messages have a different number of blocks', () => {
    renderLab();
    fireEvent.change(screen.getByLabelText('Habar B'), { target: { value: 'x'.repeat(70) } });
    expect(screen.getByText(/blok sany dürli/)).toBeInTheDocument();
  });

  it('shows validation errors', () => {
    renderLab();
    fireEvent.change(screen.getByLabelText('Habar A'), { target: { value: 'x'.repeat(201) } });
    expect(screen.getByRole('alert')).toHaveTextContent('200');
  });
});
