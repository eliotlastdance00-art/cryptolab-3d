import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import type { LabId, ProgressRepository } from '@application/index';
import { DependenciesProvider } from '../app/dependencies';
import { fakeDependencies } from '../app/testDependencies';
import { HomePage } from './HomePage';

vi.mock('../scenes/HeroScene', () => ({ default: () => null }));

const repo: ProgressRepository = {
  loadCompleted: () => new Set<LabId>(['hashing']),
  saveCompleted: () => undefined,
};

describe('HomePage', () => {
  it('lists every lab and shows progress', () => {
    render(
      <DependenciesProvider value={fakeDependencies({ progress: repo })}>
        <MemoryRouter>
          <HomePage />
        </MemoryRouter>
      </DependenciesProvider>,
    );
    expect(screen.getAllByTestId('lab-card')).toHaveLength(8);
    expect(screen.getByTestId('progress')).toHaveTextContent('1/8');
    expect(screen.getByText('Tamamlandy')).toBeInTheDocument();
  });
});
