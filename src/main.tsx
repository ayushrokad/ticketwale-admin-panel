import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/google-sans-flex';
import '@fontsource/jetbrains-mono/400.css';
import '@fontsource/jetbrains-mono/500.css';
import '../design-system/tokens.css';
import '../design-system/components.css';
import './styles/app.css';
import { App } from './App';

const params = new URLSearchParams(window.location.search);
document.documentElement.setAttribute('data-theme', params.get('theme') === 'dark' ? 'dark' : 'light');
if (params.get('contrast') === 'more') {
  document.documentElement.setAttribute('data-contrast', 'more');
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
