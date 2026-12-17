import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { LABS, type LabId } from '@application/index';
import { MemoryProgressRepository } from '../../../tests/fakes/memoryProgress';
import { DependenciesProvider } from '../app/dependencies';
import { fakeDependencies } from '../app/testDependencies';
import { HomePage } from './HomePage';

vi.mock('../scenes/HeroScene', () => ({ default: () => null }));

const renderHome = (...done: LabId[]) =>
  render(
    <DependenciesProvider
      value={fakeDependencies({ progress: new MemoryProgressRepository(done) })}
    >
      <MemoryRouter>
        <HomePage />
      </MemoryRouter>
    </DependenciesProvider>,
  );

const crypto = () => within(screen.getByRole('region', { name: 'Kriptografiýa' }));

describe('HomePage', () => {
  it('lists every lab and shows progress', () => {
    renderHome('hashing');
    expect(screen.getAllByTestId('lab-card')).toHaveLength(LABS.length);
    expect(screen.getByTestId('progress')).toHaveTextContent(`1/${LABS.length}`);
    expect(screen.getByText('Tamamlandy')).toBeInTheDocument();
  });

  it('tells a new learner what a section teaches, where to start and how hard each lab is', () => {
    renderHome();
    expect(crypto().getByText(/^Bölümi gutaranyňyzda/)).toBeInTheDocument();
    expect(crypto().getByText('0/8 sapak tamamlandy')).toBeInTheDocument();
    expect(
      crypto().getByRole('link', { name: 'Şu ýerden başlaň: Modul arifmetika' }),
    ).toHaveAttribute('href', '/lab/modular-arithmetic');
    expect(crypto().getAllByText(/^(Giriş|Esasy|Çuň)$/)).toHaveLength(8);
  });

  it('sends a returning learner to the first unfinished lab', () => {
    renderHome('modular-arithmetic', 'merkle-tree');
    expect(crypto().getByText('2/8 sapak tamamlandy')).toBeInTheDocument();
    expect(crypto().getByRole('link', { name: /^Dowam ediň: SHA-256/ })).toBeInTheDocument();
  });

  it('has nothing to continue in a finished section', () => {
    renderHome('counterexample-hunter');
    const logic = within(screen.getByRole('region', { name: 'Logika we subut' }));
    expect(logic.getByText('1/1 sapak tamamlandy')).toBeInTheDocument();
    expect(logic.queryByRole('link', { name: /başlaň|Dowam/ })).toBeNull();
  });
});
