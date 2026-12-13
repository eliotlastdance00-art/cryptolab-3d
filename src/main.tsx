import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { LocalStoragePreferencesRepository } from '@infrastructure/LocalStoragePreferencesRepository';
import { LocalStorageProgressRepository } from '@infrastructure/LocalStorageProgressRepository';
import { WebCryptoHashVerifier } from '@infrastructure/WebCryptoHashVerifier';
import { App } from '@presentation/app/App';
import { DependenciesProvider, type Dependencies } from '@presentation/app/dependencies';
import { I18nProvider } from '@presentation/i18n';
import './presentation/styles.css';

// Composition root: the only place that knows concrete infrastructure classes.
const dependencies: Dependencies = {
  progress: new LocalStorageProgressRepository(),
  hashVerifier: new WebCryptoHashVerifier(),
  preferences: new LocalStoragePreferencesRepository(),
};

const root = document.getElementById('root');
if (!root) throw new Error('#root element missing');

createRoot(root).render(
  <StrictMode>
    <DependenciesProvider value={dependencies}>
      <I18nProvider preferences={dependencies.preferences}>
        <App />
      </I18nProvider>
    </DependenciesProvider>
  </StrictMode>,
);
