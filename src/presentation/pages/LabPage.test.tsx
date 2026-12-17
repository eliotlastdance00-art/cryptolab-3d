import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { Link, MemoryRouter, Route, Routes } from 'react-router-dom';
import { decodeShareState, encodeShareState, type ProgressRepository } from '@application/index';
import { MemoryPreferencesRepository } from '../../../tests/fakes/memoryPreferences';
import { MemoryProgressRepository } from '../../../tests/fakes/memoryProgress';
import { DependenciesProvider } from '../app/dependencies';
import { fakeDependencies } from '../app/testDependencies';
import { I18nProvider } from '../i18n';
import { LabPage } from './LabPage';

vi.mock('../labs/registry', async () => {
  const { useSharedParams, useShareSnapshot } = await import('../share/SharedState');
  /** A lab that shares one text parameter and a step, like the real labs do. */
  function SharingLab() {
    const shared = useSharedParams();
    const a = shared.get('a', 'default');
    useShareSnapshot({ a: `${a}!` }, 3);
    return (
      <p>
        lab a={a} step={shared.step ?? '-'}
      </p>
    );
  }
  return {
    LAB_VIEWS: {
      hashing: SharingLab,
      'modular-arithmetic': () => <p>lab view</p>,
      'merkle-tree': () => <Link to="/lab/modular-arithmetic">to modular</Link>,
    },
  };
});

function renderAt(
  path: string,
  repo: ProgressRepository,
  preferences = new MemoryPreferencesRepository(),
) {
  return render(
    <DependenciesProvider value={fakeDependencies({ progress: repo, preferences })}>
      <I18nProvider preferences={preferences}>
        <MemoryRouter initialEntries={[path]}>
          <Routes>
            <Route path="/lab/:id" element={<LabPage />} />
          </Routes>
        </MemoryRouter>
      </I18nProvider>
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

  it('shows what a lab builds on, with a tick for what is done', () => {
    renderAt('/lab/elliptic-curves', new MemoryProgressRepository(['hashing']));
    const needs = within(screen.getByRole('list', { name: 'Öňünden gerek:' }));
    const [modular, hashing] = needs.getAllByRole('listitem');
    expect(modular).toHaveTextContent(/^Modul arifmetika$/);
    expect(hashing).toHaveTextContent('Tamamlandy ✓');
    expect(within(modular!).getByRole('link')).toHaveAttribute('href', '/lab/modular-arithmetic');
  });

  it('leads to the next lesson, and says nothing about needs when there are none', () => {
    renderAt('/lab/modular-arithmetic', memoryRepo());
    expect(screen.queryByText('Öňünden gerek:')).toBeNull();
    fireEvent.click(screen.getByRole('link', { name: /^Indiki sapak: SHA-256/ }));
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('02. SHA-256');
  });

  it('closes a section with its goal, what is left in it, and the other sections', () => {
    renderAt('/lab/post-quantum', new MemoryProgressRepository(['modular-arithmetic']));
    const end = within(screen.getByRole('navigation', { name: 'Bu bölümiň soňky sapagy' }));
    expect(end.getByText(/^Bölümi gutaranyňyzda/)).toBeInTheDocument();
    expect(end.getByRole('link', { name: /^Bu bölümde galan sapak: SHA-256/ })).toBeInTheDocument();
    const others = within(end.getByRole('list', { name: 'Beýleki bölümler:' }));
    expect(others.getAllByRole('link').map((a) => a.getAttribute('href'))).toEqual([
      '/lab/counterexample-hunter',
      '/lab/digits-of-pi',
      '/lab/why-pi-is-constant',
    ]);
  });

  it('has nothing left in a section whose only other labs are done', () => {
    renderAt('/lab/counterexample-hunter', memoryRepo());
    expect(screen.queryByRole('link', { name: /galan sapak/ })).toBeNull();
  });

  it('opens a lab in the state of a shared link', () => {
    const s = encodeShareState({ lab: 'hashing', params: { a: 'abc' }, step: 1 });
    renderAt(`/lab/hashing?s=${s}`, memoryRepo());
    expect(screen.getByText('lab a=abc step=1')).toBeInTheDocument();
    expect(screen.queryByRole('status')).toBeNull();
  });

  it('opens a shared link in the language it was shared in', () => {
    const preferences = new MemoryPreferencesRepository();
    const s = encodeShareState({ lab: 'hashing', params: {}, lang: 'en' });
    renderAt(`/lab/hashing?s=${s}`, memoryRepo(), preferences);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      '02. SHA-256 and the avalanche effect',
    );
    expect(screen.getByRole('button', { name: 'Mark as done' })).toBeInTheDocument();
    expect(document.documentElement.lang).toBe('en');
    expect(preferences.language).toBe('en');
  });

  it('shows link errors in the current language', () => {
    renderAt('/lab/hashing?s=%%%', memoryRepo(), new MemoryPreferencesRepository('en'));
    expect(screen.getByRole('status')).toHaveTextContent('Could not read the state in the link');
  });

  it('falls back to defaults with a message for a broken or old link', () => {
    renderAt('/lab/hashing?s=%%%', memoryRepo());
    expect(screen.getByText('lab a=default step=-')).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('okap bolmady');
  });

  it('names parameters it had to drop', () => {
    const s = encodeShareState({ lab: 'hashing', params: { a: 'ok', d: 'secret' } });
    renderAt(`/lab/hashing?s=${s}`, memoryRepo());
    expect(screen.getByText('lab a=ok step=-')).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('adaty bahalar ulanyldy: d.');
  });

  it('copies a link that reproduces the current state', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.assign(navigator, { clipboard: { writeText } });
    renderAt('/lab/hashing', memoryRepo());
    await act(async () => fireEvent.click(screen.getByRole('button', { name: '🔗 Linki göçür' })));
    const url = new URL(writeText.mock.calls[0]![0] as string);
    const encoded = url.hash.split('?s=')[1]!;
    expect(url.hash).toMatch(/^#\/lab\/hashing\?s=/);
    expect(decodeShareState('hashing', encoded)).toMatchObject({
      ok: true,
      value: { state: { params: { a: 'default!' }, step: 3, lang: 'tk' } },
    });
    expect(screen.getByRole('button', { name: '✓ Link göçürildi' })).toBeInTheDocument();
  });

  it('shows the link to copy by hand when the clipboard is blocked', async () => {
    Object.assign(navigator, {
      clipboard: { writeText: vi.fn().mockRejectedValue(new Error('no')) },
    });
    renderAt('/lab/hashing', memoryRepo());
    await act(async () => fireEvent.click(screen.getByRole('button', { name: '🔗 Linki göçür' })));
    const input = screen.getByLabelText('Paýlaşmak üçin link') as HTMLInputElement;
    expect(input.value).toContain('#/lab/hashing?s=');
  });

  it('shows a notice for a planned lab', () => {
    renderAt('/lab/post-quantum', memoryRepo());
    expect(screen.getByText(/taýýarlanýar/)).toBeInTheDocument();
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('shows not-found for an unknown lab', () => {
    renderAt('/lab/nope', memoryRepo());
    expect(screen.getByText('Sahypa tapylmady')).toBeInTheDocument();
  });
});
