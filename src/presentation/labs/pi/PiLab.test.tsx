import { fireEvent, render, screen, within } from '@testing-library/react';
import { SharedStateProvider } from '../../share/SharedState';
import PiLab from './PiLab';

vi.mock('../../scenes/SurfaceCircleScene', () => ({
  default: ({ surface, reach }: { surface: string; reach: number }) => (
    <div data-testid="scene">{`${surface} ${reach}`}</div>
  ),
}));

const open = (part: string) => fireEvent.click(screen.getByRole('button', { name: part }));
const choose = (name: string | RegExp) => fireEvent.click(screen.getByRole('radio', { name }));
const slide = (name: RegExp, value: number) =>
  fireEvent.change(screen.getByRole('slider', { name }), { target: { value: String(value) } });
const ratio = () => screen.getByTestId('ratio');
const click = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));

describe('PiLab', () => {
  it('keeps the numbers back until the learner moves on from the guess', () => {
    render(<PiLab />);
    expect(screen.queryByTestId('ratio')).toBeNull();
    choose('Ulalar');
    open('Indiki ädim');
    expect(ratio()).toHaveTextContent('3,1416');
    expect(screen.getByRole('status')).toBeEmptyDOMElement(); // not before trying it
    slide(/^Diametri/, 10);
    expect(screen.getByText('10,00 sm')).toBeInTheDocument();
    expect(ratio()).toHaveTextContent('3,1416');
    expect(screen.getByRole('status')).toHaveTextContent('Çaklamaňyz dogry çykmady');
    expect(screen.getByRole('status')).not.toHaveClass('is-right');
  });

  it('praises a right guess', () => {
    render(<PiLab />);
    choose('Üýtgemez');
    open('2. Ulalt');
    slide(/^Diametri/, 2);
    expect(screen.getByRole('status')).toHaveTextContent('Çaklamaňyz dogry:');
    expect(screen.getByRole('status')).toHaveClass('is-right');
  });

  it('lets the learner break "only circles give π"', () => {
    render(<PiLab />);
    open('3. Boz');
    expect(ratio()).toHaveTextContent('2,8284');
    choose('Üçburçluk');
    expect(ratio()).toHaveTextContent('3,0000');
    choose('Ellips');
    slide(/^Beýikligi/, 25);
    expect(ratio()).toHaveTextContent('2,1446');
    expect(screen.getByRole('status')).not.toHaveClass('is-right');
    choose('Tegelek üçburçluk');
    expect(ratio()).toHaveTextContent('3,1416');
    expect(screen.getByRole('status')).toHaveTextContent('Tapdyňyz!');
    expect(screen.getByRole('link', { name: /Barbier/ })).toBeInTheDocument();
  });

  it('shows the theorem with its status, and polygons closing in on the circle', () => {
    render(<PiLab />);
    open('4. Teorema');
    expect(screen.getByText('Subut edildi')).toBeInTheDocument();
    expect(ratio()).toHaveTextContent('3,000000');
    for (let i = 0; i < 8; i++) click(/köpelt/);
    expect(ratio()).toHaveTextContent('3,141590');
    expect(screen.getByRole('button', { name: /köpelt/ })).toBeDisabled();
    click(/azalt/);
    expect(screen.getByText(/768/)).toBeInTheDocument();
  });

  it('drops the condition "in the plane"', async () => {
    render(<PiLab />);
    open('6. Sfera');
    expect(await screen.findByTestId('scene')).toHaveTextContent('plane 30');
    slide(/^Radius/, 90);
    expect(ratio()).toHaveTextContent('3,1416');
    choose(/^Sfera/);
    expect(ratio()).toHaveTextContent('2,0000');
    expect(screen.getByTestId('scene')).toHaveTextContent('sphere 90');
    expect(screen.queryByRole('button', { name: 'Indiki ädim' })).toBeNull();
  });

  it('opens a shared link on its part and settings', () => {
    render(
      <SharedStateProvider
        lab="why-pi-is-constant"
        initial={{ params: { part: 'break', shape: 'triangle', size: 7 } }}
      >
        <PiLab />
      </SharedStateProvider>,
    );
    expect(screen.getByText('7,00 sm')).toBeInTheDocument();
    expect(ratio()).toHaveTextContent('3,0000');
  });
});

describe('the proof', () => {
  const add = (text: RegExp) => click(new RegExp(`^Goş: ${text.source}`));
  const verdict = () => screen.getByRole('status');
  const lines = () => screen.queryAllByRole('listitem').filter((li) => li.closest('ol'));

  beforeEach(() => {
    render(<PiLab />);
    open('5. Subut');
  });

  it('accepts a complete proof, gives the reasons and explains the false step', () => {
    for (const text of [
      /Şekil r esse/, // before "Radiusy r bolan": either order is right
      /Radiusy r bolan/,
      /Diametr hem/,
      /Kiçi tegelegiň/,
      /Degişli/,
      /Perimetrleriň/,
      /C\(r\)/,
    ])
      add(text);
    click('Subudy barla');
    expect(verdict()).toHaveTextContent('Subut taýýar');
    expect(lines()).toHaveLength(7);
    expect(screen.getByText(/ol gysgalýar/)).toBeInTheDocument();
    expect(screen.getByText(/Artykmaç galan ädim ýalňyş/)).toHaveTextContent(/hemişe gysga/);
    open('4. Teorema');
    open('5. Subut');
    expect(verdict()).toHaveTextContent('Subut taýýar'); // leaving loses nothing
  });

  it('names the line with a gap, and a move repairs it', () => {
    add(/Diametr hem/);
    add(/Şekil r esse/);
    add(/Radiusy r bolan/);
    click('Subudy barla');
    expect(verdict()).toHaveTextContent('1-nji ädime esas bolýan ädim');
    click('1-nji ädimi aşak geçir');
    expect(verdict()).toBeEmptyDOMElement(); // the old verdict is gone
    expect(document.activeElement).toHaveAccessibleName('2-nji ädimi aşak geçir');
    click('2-nji ädimi aşak geçir');
    // At the bottom "down" is off, so focus goes to "up" rather than nowhere.
    expect(document.activeElement).toHaveAccessibleName('3-nji ädimi ýokary geçir');
    click('Subudy barla');
    expect(verdict()).toHaveTextContent('Ýene 4 ädim gerek');
  });

  it('refuses the false step and says why; it can be taken out again', () => {
    add(/Taraplary ýeterlik/);
    expect(document.activeElement).toHaveAccessibleName(/^Goş:/);
    click('Subudy barla');
    expect(verdict()).toHaveTextContent('1-nji ädim ýalňyş');
    expect(within(lines()[0]!).getByText(/hemişe gysga/)).toBeInTheDocument();
    click('1-nji ädimi aýyr');
    expect(lines()).toHaveLength(0);
    expect(document.activeElement).toHaveAccessibleName(/Taraplary ýeterlik/);
  });
});
