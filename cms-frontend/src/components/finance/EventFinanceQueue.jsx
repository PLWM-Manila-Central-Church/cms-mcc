import { useCallback, useEffect, useState } from 'react';
import axios from '../../api/axiosInstance';
import ModalDialog from '../common/ModalDialog';
import CompactPagination from '../common/CompactPagination';
import { apiErrorMessage } from '../../utils/apiErrorMessage';

const types = {
  budgets: { title: 'Budget proposal', total: 'total_requested', approve: ['approve', 'Approve budget'], endpoint: 'budgets' },
  advances: { title: 'Cash advance', total: 'amount_released', approve: ['release', 'Release advance'], endpoint: 'cash-advances' },
  liquidations: { title: 'Liquidation', total: 'total_spent', approve: ['verify-and-post', 'Verify and post expenses'], endpoint: 'liquidations' },
};
const currency = (value) => new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP' }).format(Number(value || 0));
const inputStyle = { display: 'block', width: '100%', padding: 9, borderRadius: 8, border: '1px solid var(--mcc-border)', font: 'inherit' };
const pageSize = 10;

export default function EventFinanceQueue({ canUpdate, userId, onUpdated, categories, methods }) {
  const [rows, setRows] = useState([]);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [decision, setDecision] = useState(null);
  const [value, setValue] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [methodId, setMethodId] = useState('');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const posting = decision?.action === 'verify-and-post';
  const needsCategory = posting && decision.item.items?.some(({ expense_category_id }) => !expense_category_id);
  const canPost = methodId && (!needsCategory || categoryId);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await axios.get('/events/finance-queue');
      const next = Object.keys(types).flatMap((kind) => (data.data[kind] || []).map((item) => ({
        kind, item, config: types[kind],
      })));
      setRows(next);
      setPage(current => Math.min(current, Math.max(1, Math.ceil(next.length / pageSize))));
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not load event finance requests.'));
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  const open = (row, action) => {
    setDecision({ ...row, action });
    setValue(action === 'approve' ? String(row.item.total_requested) : '');
    setCategoryId(categories.length === 1 ? String(categories[0].id) : '');
    setMethodId(methods.length === 1 ? String(methods[0].id) : '');
    setFormError('');
  };

  const submit = async (event) => {
    event.preventDefault();
    const { action, item, config } = decision;
    const payload = action === 'reject' ? { reason: value.trim() }
      : action === 'approve' ? { total_approved: Number(value) }
      : action === 'release' ? { reference_number: value.trim() || null }
      : { payment_method_id: Number(methodId), ...(needsCategory && { default_category_id: Number(categoryId) }) };
    setSaving(true);
    setFormError('');
    try {
      await axios.post(`/events/${item.event_id}/${config.endpoint}/${item.id}/${action}`, payload);
      setDecision(null);
      setNotice({ approve: 'Event budget approved.', reject: 'Request returned with your reason.', release: 'Cash advance released.', 'verify-and-post': 'Liquidation posted to expenses.' }[action]);
      await load();
      onUpdated?.();
    } catch (err) {
      setFormError(apiErrorMessage(err, 'Could not save this decision.'));
    } finally { setSaving(false); }
  };

  const close = () => { if (!saving) setDecision(null); };
  const totalPages = Math.max(1, Math.ceil(rows.length / pageSize));
  return <section id="event-finance" style={{ padding: 20, border: '1px solid var(--mcc-border)', borderRadius: 12, background: 'var(--mcc-surface)' }}>
    <h2 style={{ marginTop: 0 }}>Event finance</h2>
    {loading && <p role="status">Loading event requests…</p>}
    {notice && <p role="status">{notice}</p>}
    {error && <p role="alert">{error} <button type="button" className="mcc-btn-secondary" onClick={load}>Retry</button></p>}
    {!loading && !error && rows.length === 0 && <p>No event finance requests need review.</p>}
    {!loading && !error && rows.length > 0 && <>
      <ul style={{ padding: 0, margin: 0, listStyle: 'none', display: 'grid', gap: 8 }}>
        {rows.slice((page - 1) * pageSize, page * pageSize).map(({ kind, item, config }) => {
          const row = { item, kind, config };
          const own = Number(item.submitted_by) === Number(userId);
          return <li key={kind + item.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, padding: '10px 0', borderTop: '1px solid var(--mcc-border)' }}>
            <div style={{ minWidth: 0, overflowWrap: 'anywhere' }}>
              <strong>{item.event?.title || `Event #${item.event_id}`}</strong>
              <div>{config.title} · {currency(item[config.total])}{item.title && ` · ${item.title}`}</div>
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button type="button" className="mcc-btn-secondary" onClick={() => open(row, 'detail')}>View</button>
              {canUpdate && !own && <button type="button" className="mcc-btn-primary" onClick={() => open(row, config.approve[0])}>{config.approve[1]}</button>}
              {canUpdate && !own && kind !== 'advances' && <button type="button" className="mcc-btn-secondary" onClick={() => open(row, 'reject')}>Reject</button>}
              {canUpdate && own && <span>Another reviewer is required.</span>}
            </div>
          </li>;
        })}
      </ul>
      <CompactPagination page={page} total={rows.length} totalPages={totalPages} limit={pageSize} onPageChange={setPage} />
    </>}
    <ModalDialog open={Boolean(decision)} onClose={close}
      title={decision?.action === 'detail' ? decision.config.title : decision?.action === 'reject' ? 'Reject event finance request' : decision?.config.approve[1]} maxWidth={560}>
      {decision && <form onSubmit={submit} style={{ display: 'grid', gap: 12 }}>
        <div><strong>{decision.item.event?.title}</strong><div>{currency(decision.item[decision.config.total])}</div></div>
        {decision.item.recipient_name && <p>Recipient: {decision.item.recipient_name}</p>}
        {decision.item.notes && <p style={{ overflowWrap: 'anywhere' }}>{decision.item.notes}</p>}
        {decision.item.items?.length > 0 && <ul>{decision.item.items.map(item => <li key={item.id}>{item.description} · {currency(item.amount)}</li>)}</ul>}
        {decision.action === 'reject' && <label>Reason
          <textarea style={inputStyle} value={value} required maxLength={1000} onChange={event => setValue(event.target.value)} />
        </label>}
        {decision.action === 'approve' && <label>Approved amount
          <input type="number" step="0.01" min="0.01" max={decision.item.total_requested} style={inputStyle} value={value} required onChange={event => setValue(event.target.value)} />
        </label>}
        {decision.action === 'release' && <label>Reference number (optional)
          <input style={inputStyle} value={value} maxLength={120} onChange={event => setValue(event.target.value)} />
        </label>}
        {needsCategory && <label>Expense category for uncategorized items
          <select style={inputStyle} value={categoryId} onChange={event => setCategoryId(event.target.value)} required>
            <option value="">Choose an expense category</option>
            {categories.map(category => <option key={category.id} value={category.id}>{category.category_name}</option>)}
          </select>
        </label>}
        {posting && <label>Payment method
          <select style={inputStyle} value={methodId} onChange={event => setMethodId(event.target.value)} required>
            <option value="">Choose a payment method</option>
            {methods.map(method => <option key={method.id} value={method.id}>{method.method_name}</option>)}
          </select>
        </label>}
        {posting && ((needsCategory && !categories.length) || !methods.length) && <p role="status">Set up an expense category and payment method in Finance before posting.</p>}
        {formError && <p role="alert">{formError}</p>}
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
          <button type="button" className="mcc-btn-secondary" disabled={saving} onClick={close}>{decision.action === 'detail' ? 'Done' : 'Cancel'}</button>
          {decision.action !== 'detail' && <button type="submit" className="mcc-btn-primary" disabled={saving || (decision.action === 'reject' && !value.trim()) || (posting && !canPost)}>{saving ? 'Saving…' : 'Confirm'}</button>}
        </div>
      </form>}
    </ModalDialog>
  </section>;
}
