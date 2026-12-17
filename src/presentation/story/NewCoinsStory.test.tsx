import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { DependenciesProvider } from '../app/dependencies';
import { fakeDependencies } from '../app/testDependencies';
import { NewCoinsStory } from './NewCoinsStory';

vi.mock('./three/NewCoinsCanvas', () => ({ default: () => <div data-testid="canvas" /> }));

function renderScene(scene?: string) {
  render(
    <DependenciesProvider value={fakeDependencies()}>
      <MemoryRouter initialEntries={[`/story/new-coins${scene ? `?scene=${scene}` : ''}`]}>
        <Routes>
          <Route path="/story/new-coins" element={<NewCoinsStory />} />
        </Routes>
      </MemoryRouter>
    </DependenciesProvider>,
  );
}

const click = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));
const title = () => screen.getByRole('heading', { level: 1 });

describe('NewCoinsStory', () => {
  it('walks through the five scenes, and never blocks Next', () => {
    renderScene();
    const titles = [/Pul nireden/, /Düzgün/, /100 BTC/, /Serwer ýok/, /Gaýtalaň/];
    titles.forEach((expected, i) => {
      if (i > 0) click('Indiki sahna');
      expect(title()).toHaveTextContent(expected);
    });
    expect(screen.getByRole('button', { name: 'Indiki sahna' })).toBeDisabled();
  });

  it('corrects the headline guess, then shows the transaction bytes', () => {
    renderScene('coinbase');
    expect(screen.queryByRole('list', { name: 'Tranzaksiýanyň baýtlary' })).toBeNull();
    fireEvent.click(screen.getByLabelText('Girişdäki gazet sözbaşysy'));
    expect(screen.getByRole('status')).toHaveTextContent(/^Ýok\. Sözbaşy diňe bellik/);
    const bytes = screen.getByRole('list', { name: 'Tranzaksiýanyň baýtlary' });
    expect(within(bytes).getByText('00f2052a01000000')).toBeInTheDocument();
    fireEvent.click(screen.getByLabelText('Çykyşdaky mukdar (value)'));
    expect(screen.getByRole('status')).toHaveTextContent(/^Dogry/);
  });

  it('computes the subsidy of an era from the rule', () => {
    renderScene('rule');
    const slider = screen.getByRole('slider');
    fireEvent.change(slider, { target: { value: '1' } });
    expect(slider).toHaveAttribute('aria-valuetext', '1-nji eýýam, blok başyna 25 BTC');
    expect(screen.getByText('210 000')).toBeInTheDocument();
    fireEvent.change(slider, { target: { value: '33' } });
    expect(screen.getByText(/täze bitcoin döremeýär/)).toBeInTheDocument();
  });

  it.each([
    ['rule', /nSubsidy >>= halvings;/],
    ['cheat', /state\.Invalid\(BlockValidationResult::BLOCK_CONSENSUS, "bad-cb-amount"/],
    ['network', /out\.push\(\{ node, from, hop, accepted: valid \}\);/],
  ])('shows the code of the %s scene as written, braces included', (scene, code) => {
    renderScene(scene);
    click('Kod');
    expect(screen.getByText(code)).toBeInTheDocument();
  });

  it('rejects one satoshi too many with the error Bitcoin Core gives', () => {
    renderScene('cheat');
    click('Blogy ulgama iber');
    const result = screen.getByRole('status');
    expect(result).toHaveTextContent(/ret etdi/);
    expect(result).toHaveTextContent(
      'bad-cb-amount: coinbase pays too much (actual=5000000001 vs limit=5000000000)',
    );
    fireEvent.click(screen.getByLabelText(/düzgün boýunça/));
    click('Blogy ulgama iber');
    expect(screen.getByRole('status')).toHaveTextContent(/^15 node blogy barlady we kabul etdi/);
  });

  it('keeps relaying with a node switched off', () => {
    renderScene('network');
    fireEvent.click(screen.getByRole('checkbox', { name: '6' }));
    expect(screen.getByText('Öçürilen node: 1')).toBeInTheDocument();
    click(/Täze blok iber/);
    expect(screen.getByRole('status')).toHaveTextContent(/^14 node/);
    click('Hemmesini aç');
    expect(screen.getByText('Öçürilen node: 0')).toBeInTheDocument();
  });

  it('explains each recap answer and gives the score at the end', () => {
    renderScene('recap');
    fireEvent.click(screen.getByLabelText('Blokdaky tekstden'));
    expect(screen.getByText(/^Ýok\. Täze pul diňe/)).toBeInTheDocument();
    fireEvent.click(screen.getByLabelText('Her node blogy ret eder'));
    expect(screen.queryByText(/\/ 3 dogry/)).toBeNull();
    fireEvent.click(screen.getByLabelText(/Her node-da/));
    expect(screen.getByText('2 / 3 dogry.')).toBeInTheDocument();
  });
});
