import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import type { LabId, ProgressRepository } from '@application/index';
import { DependenciesProvider } from '../app/dependencies';
import { fakeDependencies } from '../app/testDependencies';
import { LabPage } from './LabPage';

vi.mock('../labs/registry', () => ({
  LAB_VIEWS: { 'modular-arithmetic': () => <p>lab view</p> },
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

function memoryRepo(): ProgressRepository & { saved: Set<LabId> } {
  const saved = new Set<LabId>();
  return {
    saved,
    loadCompleted: () => saved,
    saveCompleted: (s) => s.forEach((x) => saved.add(x)),
  };
}

describe('LabPage', () => {
  it('renders an available lab and lets the learner complete it', () => {
    const repo = memoryRepo();
    renderAt('/lab/modular-arithmetic', repo);
    expect(screen.getByText('lab view')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Tamamladym' }));
    expect(repo.saved.has('modular-arithmetic')).toBe(true);
    expect(screen.getByRole('button', { name: 'Tamamlandy ✓' })).toBeDisabled();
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
