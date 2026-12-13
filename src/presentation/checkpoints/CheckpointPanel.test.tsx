import { fireEvent, render, screen, within } from '@testing-library/react';
import { HASHING_CHALLENGE, attemptKey } from '@application/index';
import { MemoryProgressRepository } from '../../../tests/fakes/memoryProgress';
import { DependenciesProvider } from '../app/dependencies';
import { fakeDependencies } from '../app/testDependencies';
import { ChallengeCard } from './ChallengeCard';
import { CheckpointPanel } from './CheckpointPanel';

function renderPanel(
  repo = new MemoryProgressRepository(),
  lab: 'hashing' | 'post-quantum' = 'hashing',
) {
  return render(
    <DependenciesProvider value={fakeDependencies({ progress: repo })}>
      <CheckpointPanel lab={lab} />
    </DependenciesProvider>,
  );
}

const item = (text: RegExp) => screen.getByText(text).closest('li') as HTMLElement;

describe('CheckpointPanel', () => {
  it('locks a number answer, then reveals the computed truth', () => {
    const repo = new MemoryProgressRepository();
    renderPanel(repo);
    const cp = item(/256 bitinden näçesi üýtgär/);
    const submit = within(cp).getByRole('button', { name: 'Jogaby berkit' });
    expect(submit).toBeDisabled();
    fireEvent.change(within(cp).getByLabelText('Siziň çaklamaňyz'), { target: { value: '128' } });
    fireEvent.click(submit);
    expect(within(cp).getByText('✓ Dogry')).toBeInTheDocument();
    expect(within(cp).getByText(/hasaplanan netije/)).toBeInTheDocument();
    expect(within(cp).queryByRole('button', { name: 'Jogaby berkit' })).toBeNull();
    expect(screen.getByTestId('checkpoint-summary')).toHaveTextContent(
      '1 / 3 jogap berildi · 1 dogry',
    );
    expect(repo.attempts.get(attemptKey('hashing', 'checkpoint', 'avalanche-bits'))).toEqual({
      answer: 128,
      correct: true,
    });
  });

  it('grades a yes/no prediction and explains the truth', () => {
    renderPanel();
    const cp = item(/iki gezek hasaplananda/);
    fireEvent.click(within(cp).getByLabelText('Hawa'));
    fireEvent.click(within(cp).getByRole('button', { name: 'Jogaby berkit' }));
    expect(within(cp).getByText('✗ Ýalňyş')).toBeInTheDocument();
    expect(within(cp).getByText(/kesgitli funksiýa/)).toBeInTheDocument();
  });

  it('supports multiple choice', () => {
    renderPanel(new MemoryProgressRepository(), 'post-quantum');
    const cp = item(/Babai usuly/);
    fireEvent.click(within(cp).getByLabelText(/Gysga, takmynan perpendikulýar/));
    fireEvent.click(within(cp).getByRole('button', { name: 'Jogaby berkit' }));
    expect(within(cp).getByText('✓ Dogry')).toBeInTheDocument();
  });

  it('restores locked answers from progress', () => {
    const repo = new MemoryProgressRepository();
    repo.saveAttempt(attemptKey('hashing', 'checkpoint', 'padding-blocks'), {
      answer: 1,
      correct: false,
    });
    renderPanel(repo);
    const cp = item(/56 baýtlyk habar/);
    expect(within(cp).getByText('✗ Ýalňyş')).toBeInTheDocument();
    expect(within(cp).getByText(/hasaplanan netije/)).toHaveTextContent('2');
  });
});

describe('ChallengeCard', () => {
  function renderCard(
    repo: MemoryProgressRepository,
    state: { a: string; b: string; distance: number },
  ) {
    return render(
      <DependenciesProvider value={fakeDependencies({ progress: repo })}>
        <ChallengeCard lab="hashing" challenge={HASHING_CHALLENGE} state={state} />
      </DependenciesProvider>,
    );
  }

  it('turns met when the lab state passes and remembers it', () => {
    const repo = new MemoryProgressRepository();
    const { rerender } = renderCard(repo, { a: 'abc', b: 'abd', distance: 100 });
    expect(screen.getByTestId('challenge')).not.toHaveClass('is-met');
    rerender(
      <DependenciesProvider value={fakeDependencies({ progress: repo })}>
        <ChallengeCard
          lab="hashing"
          challenge={HASHING_CHALLENGE}
          state={{ a: 'abc', b: 'abd', distance: 150 }}
        />
      </DependenciesProvider>,
    );
    expect(screen.getByTestId('challenge')).toHaveClass('is-met');
    expect(repo.attempts.has(attemptKey('hashing', 'challenge', 'strong-avalanche'))).toBe(true);
  });

  it('shows an earlier success even if the state no longer passes', () => {
    const repo = new MemoryProgressRepository();
    repo.saveAttempt(attemptKey('hashing', 'challenge', 'strong-avalanche'), {
      answer: null,
      correct: true,
    });
    renderCard(repo, { a: 'a', b: 'a', distance: 0 });
    expect(screen.getByTestId('challenge')).toHaveTextContent('Ýerine ýetirildi');
  });
});
