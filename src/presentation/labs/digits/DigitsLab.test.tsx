import { act, fireEvent, render, screen } from '@testing-library/react';
import { FakeComputeEngine } from '../../../../tests/fakes/fakeCompute';
import { DependenciesProvider } from '../../app/dependencies';
import { fakeDependencies } from '../../app/testDependencies';
import DigitsLab from './DigitsLab';

function open(part: RegExp, engine = new FakeComputeEngine()) {
  render(
    <DependenciesProvider value={fakeDependencies({ compute: () => engine })}>
      <DigitsLab />
    </DependenciesProvider>,
  );
  go(part);
  return engine;
}
const go = (name: RegExp) => fireEvent.click(screen.getByRole('button', { name }));
const slide = (name: RegExp, value: number) =>
  fireEvent.change(screen.getByRole('slider', { name }), { target: { value: String(value) } });
const compute = () => act(async () => go(/^Hasapla$/));
const search = (run: string) =>
  fireEvent.change(screen.getByRole('textbox'), { target: { value: run } });

describe('DigitsLab', () => {
  it.each([
    ['2', 'Çaklamaňyz dogry:', true],
    ['95', 'Çaklamaňyz dogry çykmady', false],
  ])('answers the guess %s only at 96 sides', (guess, answer, right) => {
    open(/^1\. /);
    fireEvent.click(screen.getByRole('radio', { name: guess }));
    go(/^Indiki ädim/);
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
    slide(/ikeltmek/, 4);
    expect(screen.getByRole('status')).toHaveTextContent(answer);
    expect(screen.getByRole('status').classList.contains('is-right')).toBe(right);
    expect(screen.getByTestId('certain')).toHaveTextContent('96 tarap: oturdan soň 2 san anyk');
  });

  it('lets rounding turn π into 0', () => {
    open(/Boz/);
    expect(screen.getByRole('status')).toHaveTextContent('takyklaşýar');
    slide(/ikeltmek/, 20);
    expect(screen.getByRole('status')).toHaveTextContent('indi gowulanmaýar');
    slide(/ikeltmek/, 28);
    expect(screen.getByRole('status')).toHaveTextContent('Jogap 0 boldy');
    expect(screen.getByTestId('float')).toHaveTextContent('0,000000000000000');
    expect(screen.getByTestId('chart-readout')).toHaveTextContent('kompýuter sany 0');
  });

  it('reads the chart under the pointer', () => {
    open(/Boz/);
    const plot = document.querySelector('.rounding-chart rect')!;
    plot.getBoundingClientRect = () => ({ left: 0, width: 400 }) as DOMRect;
    fireEvent.pointerMove(plot, { clientX: 388 });
    expect(screen.getByTestId('chart-readout')).toHaveTextContent('bitin sanlar 18');
    fireEvent.pointerLeave(plot);
    expect(screen.getByTestId('chart-readout')).toHaveTextContent('bitin sanlar 0');
  });

  it('compares the methods and computes digits as a job', async () => {
    const engine = open(/Çaltlandyr/);
    slide(/Ädim/, 10);
    expect(screen.getByRole('row', { name: /Machin/ })).toHaveTextContent('14');
    fireEvent.click(screen.getByRole('radio', { name: '100' }));
    await compute();
    expect(engine.jobs[0]).toMatchObject({ task: 'pi-digits', input: { decimals: 100 } });
    expect(screen.getByTestId('digits')).toHaveTextContent(/^3,1415926535 8979323846/);
    expect(screen.getByRole('status')).toHaveTextContent('100 san taýýar');
  });

  it('shows only the ends of a long result', async () => {
    open(/Çaltlandyr/);
    fireEvent.click(screen.getByRole('radio', { name: /^10\s000$/ }));
    await compute();
    expect(screen.getByTestId('digits')).toHaveTextContent(/ýene 9\s650 san/);
    expect(screen.getByTestId('digits')).toHaveTextContent(/5256375678$/);
  });

  it('can stop a long job, and says when one fails', async () => {
    const engine = open(/Çaltlandyr/, new FakeComputeEngine('hold'));
    await compute();
    act(() => engine.jobs[0]!.report(0.4));
    expect(screen.getByRole('progressbar')).toHaveValue(0.4);
    await act(async () => go(/Duruz|Sakla|Bes/));
    expect(engine.jobs[0]!.outcome).toEqual({ kind: 'cancelled' });
    expect(screen.queryByRole('progressbar')).toBeNull();
    engine.behaviour = 'fail';
    await compute();
    expect(screen.getByRole('alert')).toBeInTheDocument();
  });

  it('finds where a left-out term spoils the digits', () => {
    open(/Barla/);
    expect(screen.getByTestId('check')).toHaveTextContent(/1\s000 san doly gabat gelýär/);
    fireEvent.click(screen.getByRole('checkbox'));
    expect(screen.getByTestId('check')).toHaveTextContent('528-nji orunda');
    expect(document.querySelectorAll('.is-wrong')).toHaveLength(1);
    slide(/Goýberilen/, 2);
    expect(screen.getByTestId('check')).toHaveTextContent('2-nji orunda');
  });

  it('searches the computed digits, and does not call an absent run impossible', async () => {
    open(/Açyk sorag/);
    expect(screen.getByText('Entek subut edilmedi', { exact: false })).toBeInTheDocument();
    expect(screen.queryByRole('textbox')).toBeNull();
    await compute();
    search('99a9999');
    expect(screen.getByRole('textbox')).toHaveValue('999999');
    expect(screen.getByTestId('found')).toHaveTextContent('762-nji orundan');
    search('0000000');
    expect(screen.getByTestId('found')).toHaveTextContent('«π-de ýok» diýmek däl');
  });
});
