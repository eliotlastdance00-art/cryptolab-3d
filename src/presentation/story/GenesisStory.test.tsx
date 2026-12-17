import { act, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { GENESIS } from '@application/index';
import { FakeMiningEngine } from '../../../tests/fakes/fakeMining';
import { DependenciesProvider } from '../app/dependencies';
import { fakeDependencies } from '../app/testDependencies';
import { GenesisStory } from './GenesisStory';

vi.mock('./three/GenesisCanvas', () => ({ default: () => <div data-testid="canvas" /> }));

function Where() {
  return <output data-testid="where">{useLocation().search}</output>;
}

function renderStory(path = '/story/genesis', engine = new FakeMiningEngine()) {
  render(
    <DependenciesProvider value={fakeDependencies({ mining: () => engine })}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route
            path="/story/genesis"
            element={
              <>
                <GenesisStory />
                <Where />
              </>
            }
          />
        </Routes>
      </MemoryRouter>
    </DependenciesProvider>,
  );
  return engine;
}

const next = () => fireEvent.click(screen.getByRole('button', { name: 'Indiki sahna' }));

describe('GenesisStory', () => {
  it('follows the URL when it changes while the page is open', () => {
    renderStory();
    fireEvent.click(screen.getByRole('button', { name: /4-nji sahna/ }));
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Nonce gözlegi');
    expect(screen.getByTestId('where')).toHaveTextContent('?scene=mine');
  });

  it('opens on the letter and keeps the scene in the URL', () => {
    renderStory();
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('31-nji oktýabr 2008');
    expect(screen.getByText(/kimdigi şu güne çenli näbelli/)).toBeInTheDocument();
    next();
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('3-nji ýanwar 2009');
    expect(screen.getByTestId('where')).toHaveTextContent('?scene=headline');
  });

  it('starts at the scene named in a link', () => {
    renderStory('/story/genesis?scene=assemble');
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('80 baýt');
  });

  it('decodes the real headline from the coinbase bytes', () => {
    renderStory('/story/genesis?scene=headline');
    fireEvent.click(screen.getByRole('button', { name: 'Baýtlary oka' }));
    expect(screen.getByText(/Chancellor on brink of second bailout for banks/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '✓ Baýtlar okaldy' })).toBeDisabled();
  });

  it('switches the explanation layer to code', () => {
    renderStory('/story/genesis?scene=assemble');
    fireEvent.click(screen.getByRole('button', { name: 'Kod' }));
    expect(screen.getByText(/SHA256\(SHA256\(header\)\)/)).toBeInTheDocument();
  });

  it('mines through the port and issues a witness card from the verified hash', async () => {
    const engine = renderStory('/story/genesis?scene=mine');
    fireEvent.click(screen.getByLabelText('Takmynan 4,29 milliard'));
    expect(screen.getByText(/^Dogry: 2³²/)).toBeInTheDocument();
    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Mining başlat' })));
    expect(engine.jobs[0]).toMatchObject({ start: GENESIS.nonce - 1_000_000 });
    expect(screen.getByRole('button', { name: '✓ Blok tapyldy' })).toBeDisabled();
    next();
    expect(screen.getByText(GENESIS.hash)).toBeInTheDocument();
    // Testing Library collapses the NBSP group separators to plain spaces.
    expect(screen.getByText(/1 000 001 synanyşyk/)).toBeInTheDocument();
  });

  it('says when mining broke off, and lets the learner start again', async () => {
    const engine = new FakeMiningEngine();
    engine.failNext = true;
    renderStory('/story/genesis?scene=mine', engine);
    const mine = () =>
      act(async () => fireEvent.click(screen.getByRole('button', { name: 'Mining başlat' })));
    await mine();
    expect(screen.getByRole('alert')).toHaveTextContent('Täzeden synap görüň');
    await mine();
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.getByRole('button', { name: '✓ Blok tapyldy' })).toBeDisabled();
  });

  it('asks the learner to mine first when the witness card has no computation yet', () => {
    renderStory('/story/genesis?scene=witness');
    expect(screen.getByText(/Ilki öňki sahnada mining ediň/)).toBeInTheDocument();
  });

  it('moves with the arrow keys', () => {
    renderStory();
    fireEvent.keyDown(screen.getByRole('region', { name: /oktýabr/ }), { key: 'ArrowRight' });
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('3-nji ýanwar 2009');
  });
});
