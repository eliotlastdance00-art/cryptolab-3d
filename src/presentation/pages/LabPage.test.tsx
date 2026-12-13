import { fireEvent, render, screen } from '@testing-library/react';
import { Link, MemoryRouter, Route, Routes } from 'react-router-dom';
import type { ProgressRepository } from '@application/index';
import { MemoryProgressRepository } from '../../../tests/fakes/memoryProgress';
import { DependenciesProvider } from '../app/dependencies';
import { fakeDependencies } from '../app/testDependencies';
import { LabPage } from './LabPage';

vi.mock('../labs/registry', () => ({
  LAB_VIEWS: {
    'modular-arithmetic': () => <p>lab view</p>,
    'merkle-tree': () => <Link to="/lab/modular-arithmetic">to modular</Link>,
  },
}));

function renderAt(path: string, repo: ProgressRepository) {
  return render(
    <DependenciesProvider value={fakeDependencies({ progress: repo })}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/lab/:id" element={<LabPage />} />
        </Routes>
      </MemoryRouter>
    </DependenciesProvider>,
  );
}

const memoryRepo = () => new MemoryProgressRepository();

describe('LabPage', () => {
  it('renders an available lab and lets the learner complete it', () => {
    const repo = memoryRepo();
    renderAt('/lab/modular-arithmetic', repo);
    expect(screen.getByText('lab view')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Tamamladym' }));
    expect(repo.completed.has('modular-arithmetic')).toBe(true);
    expect(screen.getByRole('button', { name: 'Tamamlandy ✓' })).toBeDisabled();
    expect(screen.getByRole('heading', { name: 'Öňünden çakla, soň barla' })).toBeInTheDocument();
  });

  it('starts fresh state when navigating from one lab to another', () => {
    const repo = memoryRepo();
    renderAt('/lab/merkle-tree', repo);
    fireEvent.click(screen.getByRole('button', { name: 'Tamamladym' }));
    expect(screen.getByTestId('checkpoint-summary')).toHaveTextContent('0 / 2');
    fireEvent.click(screen.getByText('to modular'));
    expect(screen.getByRole('button', { name: 'Tamamladym' })).toBeEnabled();
    expect(screen.getByTestId('checkpoint-summary')).toHaveTextContent('0 / 3');
  });

  it('shows a notice for a planned lab', () => {
    renderAt('/lab/hashing', memoryRepo());
    expect(screen.getByText(/taýýarlanýar/)).toBeInTheDocument();
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('shows not-found for an unknown lab', () => {
    renderAt('/lab/nope', memoryRepo());
    expect(screen.getByText('Sahypa tapylmady')).toBeInTheDocument();
  });
});
