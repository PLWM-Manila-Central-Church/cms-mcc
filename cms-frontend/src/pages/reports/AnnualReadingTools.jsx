import { useEffect, useState } from 'react';
import axiosInstance from '../../api/axiosInstance';
import downloadPrivateFile from '../../utils/downloadPrivateFile';
import ModalDialog from '../../components/common/ModalDialog';

const messageFor = (error, fallback) => error.response?.data?.error?.message || error.response?.data?.message || fallback;
const LABELS = { pending: 'Awaiting review', approved: 'Approved', returned: 'Returned' };

export default function AnnualReadingTools({ year, canManage, onPublish, styles }) {
  const [open, setOpen] = useState(false);
  const [proofs, setProofs] = useState(null);
  const [plan, setPlan] = useState(null);
  const [preview, setPreview] = useState(null);
  const [review, setReview] = useState(null);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    if (!open) return undefined;
    const controller = new AbortController();
    setProofs(null);
    setError('');
    axiosInstance.get('/bible-reading/proofs', { params: { year }, signal: controller.signal })
      .then((response) => setProofs(response.data.data))
      .catch((failure) => {
        if (!controller.signal.aborted) setError(messageFor(failure, 'The evidence list could not be loaded.'));
      });
    return () => controller.abort();
  }, [open, year]);

  const act = async (fn, fallback) => {
    setBusy(true); setError(''); setNotice('');
    try { await fn(); }
    catch (failure) { setError(messageFor(failure, fallback)); }
    finally { setBusy(false); }
  };

  const choosePlan = async (event) => {
    const file = event.target.files[0];
    setPlan(null); setPreview(null); setError(''); setNotice('');
    if (!file) return;
    if (file.size > 480 * 1024) { setError('Choose a plan file under 480 KB.'); return; }
    try { setPlan(JSON.parse(await file.text())); }
    catch { setError('Choose a valid JSON reading plan.'); }
  };

  const publish = () => act(async () => {
    await axiosInstance.post('/bible-reading/plans', plan);
    setNotice(`${preview.year} plan published.`);
    onPublish(preview.year);
    setPlan(null); setPreview(null);
  }, 'The plan could not be published.');

  const sendReview = (event) => {
    event.preventDefault();
    act(async () => {
      const response = await axiosInstance.patch(`/bible-reading/proofs/${review.id}`, { decision: review.decision, reason });
      setProofs((current) => current.map((proof) => proof.id === review.id ? { ...proof, ...response.data.data } : proof));
      setNotice('Evidence review saved.');
      setReview(null);
    }, 'The review could not be saved.');
  };

  return (
    <section style={styles.panel} aria-label="Annual Bible Reading">
      <button type="button" style={styles.button} aria-expanded={open} onClick={() => setOpen((current) => !current)}>Annual reading and evidence</button>
      {open && <div style={{ display: 'grid', gap: 12, marginTop: 12 }}>
        {error && <p role="alert" style={styles.error}>{error}</p>}
        {notice && <p role="status" style={styles.sub}>{notice}</p>}
        {canManage && <div style={{ display: 'grid', gap: 8, justifyItems: 'start' }}>
          <strong>Publish a reading plan</strong>
          <label style={styles.field}>Plan file (JSON)
            <input type="file" accept="application/json,.json" onChange={choosePlan} disabled={busy} style={{ maxWidth: '100%' }} />
          </label>
          <div style={{ ...styles.controls, flexWrap: 'wrap' }}>
            <button type="button" style={styles.button} disabled={busy} onClick={() => act(() => downloadPrivateFile('/bible-reading/plans/template', 'bible-reading-plan-template.json'), 'The template could not be downloaded.')}>Download template</button>
            <button type="button" style={styles.button} disabled={!plan || busy} onClick={() => act(async () => {
              const response = await axiosInstance.post('/bible-reading/plans/preview', plan);
              setPreview(response.data.data);
            }, 'The plan could not be validated.')}>Preview plan</button>
          </div>
          {preview && <div style={{ ...styles.controls, flexWrap: 'wrap' }}>
            <span>{preview.year} · {preview.target_days} reading days</span>
            <button type="button" style={styles.primary} disabled={busy} onClick={publish}>Publish {preview.year} plan</button>
          </div>}
        </div>}
        <div>
          <h3 style={styles.panelTitle}>{year} completion evidence</h3>
          {!proofs && !error && <p style={styles.empty}>Loading evidence…</p>}
          {proofs?.length === 0 && <p style={styles.empty}>No evidence submitted for {year}.</p>}
          {proofs?.map((proof) => <div key={proof.id} style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', padding: '8px 0', borderBottom: '1px solid var(--mcc-border)' }}>
            <div><strong>{proof.member_name}</strong><p style={styles.sub}>{LABELS[proof.status]}{proof.review_reason && ` · ${proof.review_reason}`}</p></div>
            <div style={{ ...styles.controls, flexWrap: 'wrap' }}>
              <button type="button" style={styles.button} disabled={busy} onClick={() => act(() => downloadPrivateFile(`/bible-reading/proofs/${proof.id}/file`, `${year}-reading-evidence-${proof.id}`), 'The evidence file could not be downloaded.')}>Download evidence</button>
              {canManage && proof.status === 'pending' && <button type="button" style={styles.primary} disabled={busy} onClick={() => { setReview({ ...proof, decision: 'approved' }); setReason(''); }}>Approve</button>}
              {canManage && proof.status !== 'returned' && <button type="button" style={styles.button} disabled={busy} onClick={() => { setReview({ ...proof, decision: 'returned' }); setReason(''); }}>Return evidence</button>}
            </div>
          </div>)}
        </div>
      </div>}
      {review && <ModalDialog open title={review.decision === 'approved' ? 'Approve completion evidence' : 'Return completion evidence'} onClose={() => { if (!busy) setReview(null); }}>
        <form onSubmit={sendReview} style={{ display: 'grid', gap: 12 }}>
          <p>{review.member_name} · {year}</p>
          {review.decision === 'returned' && <label style={styles.field}>Reason for return
            <textarea style={styles.input} required maxLength={500} value={reason} onChange={(event) => setReason(event.target.value)} />
          </label>}
          {error && <p role="alert" style={styles.error}>{error}</p>}
          <button type="submit" style={styles.primary} disabled={busy}>{busy ? 'Saving…' : 'Confirm review'}</button>
        </form>
      </ModalDialog>}
    </section>
  );
}
