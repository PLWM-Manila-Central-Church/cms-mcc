import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import './styles/workspace.css';
import './styles/roleWorkspaces.css';
import App from './App';
import reportWebVitals from './reportWebVitals';
import { enablePreviewApi } from './preview/mockApi';

if (process.env.REACT_APP_PREVIEW_MODE === 'true') enablePreviewApi();

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

// If you want to start measuring performance in your app, pass a function
// to log results (for example: reportWebVitals(console.log))
// or send to an analytics endpoint. Learn more: https://bit.ly/CRA-vitals
reportWebVitals();
