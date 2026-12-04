import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './styles/base.css';

// The intro loader plays first. Flag it before the first render, so every component sees it
// from the start and holds back heavy work (WebGL setup, layout refreshes) until it finishes.
document.documentElement.classList.add('intro-active');

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
