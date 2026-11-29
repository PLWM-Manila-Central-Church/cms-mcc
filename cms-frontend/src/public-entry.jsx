import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import PublicRoutes from './routes/PublicRoutes';

const root = createRoot(document.getElementById('root'));

root.render(
  <StrictMode>
    <BrowserRouter>
      <PublicRoutes />
    </BrowserRouter>
  </StrictMode>,
);
