import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { LABS } from '@application/index';
import { MemoryPreferencesRepository } from '../../../tests/fakes/memoryPreferences';
import { LabCard } from '../components/LabCard';
import { I18nProvider } from './I18nProvider';
import { LanguageSwitcher } from './LanguageSwitcher';

const lab = LABS.find((l) => l.id === 'proof-of-work')!;

function renderWith(preferences = new MemoryPreferencesRepository()) {
  const view = render(
    <I18nProvider preferences={preferences}>
      <MemoryRouter>
        <LanguageSwitcher />
        <LabCard lab={lab} done={false} />
      </MemoryRouter>
    </I18nProvider>,
  );
  return { ...view, preferences };
}

const card = () => screen.getByTestId('lab-card');

describe('I18nProvider + LanguageSwitcher', () => {
  beforeEach(() => document.documentElement.setAttribute('lang', 'tk'));

  it('starts in Turkmen and marks it as the pressed language', () => {
    renderWith();
    expect(card()).toHaveTextContent('Nonce gözläň');
    expect(screen.getByRole('button', { name: /Türkmençe/ })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(document.documentElement.lang).toBe('tk');
  });

  it('switches every string, <html lang> and the saved preference', () => {
    const { preferences } = renderWith();
    fireEvent.click(screen.getByRole('button', { name: /English/ }));
    expect(card()).toHaveTextContent('Search for a nonce');
    expect(document.documentElement.lang).toBe('en');
    expect(preferences.language).toBe('en');
  });

  it('starts in the saved language', () => {
    renderWith(new MemoryPreferencesRepository('en'));
    expect(card()).toHaveTextContent('Open');
    expect(document.documentElement.lang).toBe('en');
  });

  it('renders the same structure in both languages (snapshot)', () => {
    const { container } = renderWith();
    expect(container.innerHTML).toMatchSnapshot('tk');
    fireEvent.click(screen.getByRole('button', { name: /English/ }));
    expect(container.innerHTML).toMatchSnapshot('en');
  });
});
