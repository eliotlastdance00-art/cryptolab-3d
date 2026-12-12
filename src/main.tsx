import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { LocalStorageProgressRepository } from '@infrastructure/LocalStorageProgressRepository';
import { App } from '@presentation/app/App';
import { DependenciesProvider, type Dependencies } from '@presentation/app/dependencies';
import './presentation/styles.css';

// Composition root: the only place that knows concrete infrastructure classes.
const dependencies: Dependencies = {
  progress: new LocalStorageProgressRepository(),
};

const root = document.getElementById('root');
if (!root) throw new Error('#root element missing');

createRoot(root).render(
  <StrictMode>
    <DependenciesProvider value={dependencies}>
      <App />
    </DependenciesProvider>
  </StrictMode>,
);
