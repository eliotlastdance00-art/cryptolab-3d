import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { LABS } from '@application/index';
import { MemoryProgressRepository } from '../../../tests/fakes/memoryProgress';
import { DependenciesProvider } from '../app/dependencies';
import { fakeDependencies } from '../app/testDependencies';
import { HomePage } from './HomePage';

vi.mock('../scenes/HeroScene', () => ({ default: () => null }));

const repo = new MemoryProgressRepository(['hashing']);

describe('HomePage', () => {
  it('lists every lab and shows progress', () => {
    render(
      <DependenciesProvider value={fakeDependencies({ progress: repo })}>
        <MemoryRouter>
          <HomePage />
        </MemoryRouter>
      </DependenciesProvider>,
    );
    expect(screen.getAllByTestId('lab-card')).toHaveLength(LABS.length);
    expect(screen.getByTestId('progress')).toHaveTextContent(`1/${LABS.length}`);
    expect(screen.getByText('Tamamlandy')).toBeInTheDocument();
  });
});
