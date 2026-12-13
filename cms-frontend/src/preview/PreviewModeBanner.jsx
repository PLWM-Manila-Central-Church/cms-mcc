import { useAuth } from '../context/AuthContext';
import { PREVIEW_ROLES, resetPreviewData } from './mockApi';
import './previewMode.css';

const PREVIEW_MODE = process.env.REACT_APP_PREVIEW_MODE === 'true';

export default function PreviewModeBanner() {
  const { user, selectPreviewRole } = useAuth();
  if (!PREVIEW_MODE) return null;

  return (
    <aside className="mcc-preview-banner" aria-label="Synthetic preview controls">
      <strong>Preview — Synthetic Data</strong>
      <span className="mcc-preview-description">Actions stay in this browser; email, SMS, uploads, and production records are not changed.</span>
      <label className="mcc-preview-role">
        <span>View as</span>
        <select value={user?.roleName || PREVIEW_ROLES[0]} onChange={(event) => selectPreviewRole(event.target.value)}>
          {PREVIEW_ROLES.map((role) => <option key={role} value={role}>{role}</option>)}
        </select>
      </label>
      <button type="button" onClick={resetPreviewData}>Reset demo data</button>
    </aside>
  );
}
