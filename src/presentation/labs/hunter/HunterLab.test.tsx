import { fireEvent, render, screen, within } from '@testing-library/react';
import { HUNTER_CLAIMS, LANGUAGES } from '@application/index';
import { translatorFor } from '../../i18n/translator';
import { SharedStateProvider } from '../../share/SharedState';
import HunterLab from './HunterLab';

const click = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));
const choose = (name: string | RegExp) => fireEvent.click(screen.getByRole('radio', { name }));
const type = (n: string) =>
  fireEvent.change(screen.getByRole('textbox', { name: 'n =' }), { target: { value: n } });
const status = () => screen.queryByTestId('claim-status');
const shown = () => screen.getByTestId('case');

describe('HunterLab', () => {
  it('lets the learner break the first claim by hand', () => {
    render(<HunterLab />);
    expect(screen.queryByRole('textbox')).toBeNull(); // predict first
    choose('Hawa, hemişe');
    for (let i = 0; i < 4; i++) click('n-i bir artdyr');
    expect(shown()).toHaveTextContent('5 nokat: iň köp 16 bölek');
    expect(status()).toBeNull();
    click('n-i bir artdyr');
    expect(shown()).toHaveTextContent('6 nokat: iň köp 31 bölek. Tassyklama boýunça 32 bolmaly.');
    expect(status()).toHaveTextContent('Ýalňyş: n = 6 garşy mysal');
    expect(screen.getByText(/Çaklamaňyz dogry çykmady/)).toBeInTheDocument();
    const trials = screen.getByRole('list', { name: 'Synan sanlaryňyz' });
    expect(within(trials).getAllByRole('button')).toHaveLength(5);
    expect(screen.getByRole('radio', { name: 'Bilemok' })).toBeDisabled();
  });

  it('a search that finds nothing asks what it is worth before showing the truth', () => {
    render(<HunterLab />);
    click('Tassyklama 3');
    choose('Hawa, hemişe');
    click('Kompýuter gözlesin');
    expect(screen.getByRole('status')).toHaveTextContent(/1 – 10 000 .* Garşy mysal tapmady/);
    expect(status()).toBeNull();
    choose('Tassyklama subut edildi');
    expect(screen.getByText(/^Ýok\. Barlanmadyk tükeniksiz/)).toBeInTheDocument();
    expect(status()).toHaveTextContent('n = 12 055 735 790 331 359 447 442 538 767 garşy mysal');
    click('Garşy mysaly görkez');
    // The question stays next to its answer, even after the counterexample is known.
    expect(screen.getByRole('radio', { name: 'Tassyklama subut edildi' })).toBeChecked();
    expect(status()?.querySelectorAll('wbr')).toHaveLength(9);
    expect(shown()).toHaveTextContent('Takyk kwadrat!');
    expect(screen.queryByRole('button', { name: 'Garşy mysaly görkez' })).toBeNull();
  });

  it('keeps "proved" for the claim that has a proof', () => {
    render(<HunterLab />);
    click('Tassyklama 4');
    choose('Bilemok');
    click('Kompýuter gözlesin');
    choose('Diňe şu sanlar barlandy');
    expect(status()).toHaveTextContent(/^Subut edildi$/);
    expect(screen.getByText(/induksiýa/)).toBeInTheDocument();
    click('Indiki tassyklama');
    choose('Hawa, hemişe');
    type('27');
    click('Barla');
    expect(shown()).toHaveTextContent('27 sanyndan 111 ädimde 1-e geldik. Iň beýik ýeri 9 232.');
    click('Kompýuter gözlesin');
    choose('Diňe şu sanlar barlandy');
    expect(status()).toHaveTextContent(/^Çaklama/);
    expect(screen.getByText(/hiç kim anyk bilenok/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Indiki tassyklama' })).toBeNull();
  });

  it('explains a bad number and keeps each claim’s progress when switching', () => {
    render(<HunterLab />);
    choose('Bilemok');
    type('abc');
    click('Barla');
    expect(screen.getByRole('alert')).toHaveTextContent('Diňe bitin san');
    type('11');
    expect(screen.queryByRole('alert')).toBeNull();
    click('Barla');
    expect(screen.getByRole('alert')).toHaveTextContent('1 we 10 aralygyndaky');
    type('6');
    click('Barla');
    click('Tassyklama 2');
    expect(status()).toBeNull();
    click('Tassyklama 1, tamamlandy');
    expect(status()).toHaveTextContent('n = 6');
    click('Täzeden başla');
    expect(status()).toBeNull();
    expect(screen.getByRole('button', { name: 'Tassyklama 1' })).toBeInTheDocument();
  });

  it('opens a shared link on its claim and number, without giving the answer away', () => {
    render(
      <SharedStateProvider lab="counterexample-hunter" initial={{ params: { claim: 2, n: '40' } }}>
        <HunterLab />
      </SharedStateProvider>,
    );
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent('n² + n + 41');
    expect(status()).toBeNull();
    choose('Ýok, bir ýerde bozulýar');
    click('Barla');
    expect(shown()).toHaveTextContent('1 681 = 41 · 41');
  });

  it.each(LANGUAGES)('fills every value in its sentences (%s)', (lang) => {
    const { translate } = translatorFor(lang);
    for (const claim of HUNTER_CLAIMS)
      for (const n of [claim.from, claim.from + 5n, claim.maxCase]) {
        const text = translate(claim.look(n).text);
        expect(text, `${claim.id} ${n}`).not.toMatch(/[{}]|^hunter\./);
      }
  });
});
