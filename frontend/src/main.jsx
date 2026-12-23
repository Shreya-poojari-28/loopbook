import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Provider } from 'react-redux';
import { registerServiceWorker, watchConnection } from '@/app/offline.js';
import { restoreSession } from '@/app/session.js';
import { makeStore } from '@/app/store.js';
import { ToastProvider } from '@/components/ui/index.js';
import { resumePreview } from '@/features/auth/preview.js';
import { ThemeSync } from '@/theme/ThemeSync.jsx';
import App from './App.jsx';
import './index.css';

const store = makeStore();

// Sign back in from the refresh cookie (once, before React's StrictMode double effects).
if (!resumePreview(store.dispatch)) restoreSession(store.dispatch);
// Saved make kits open offline (production builds only).
registerServiceWorker();
watchConnection(store);

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Provider store={store}>
      <ThemeSync />
      <ToastProvider>
        <App />
      </ToastProvider>
    </Provider>
  </StrictMode>,
);
