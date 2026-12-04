import { useCallback, useState } from 'react';
import { Link } from 'react-router-dom';
import axiosInstance from '../../api/axiosInstance';
import { apiErrorMessage } from '../../utils/apiErrorMessage';
import ModalDialog from '../common/ModalDialog';
import SearchableMemberPicker from '../common/SearchableMemberPicker';

export default function AssignCellGroupLeaderDialog({ group, onClose, onAssigned }) {
  const [memberId, setMemberId] = useState('');
  const [reason, setReason] = useState('');
  const [replacement, setReplacement] = useState(null);
  const [source, setSource] = useState(null);
  const [confirmReplace, setConfirmReplace] = useState(false);
  const [confirmMove, setConfirmMove] = useState(false);
  const [error, setError] = useState('');
  const [needsActivation, setNeedsActivation] = useState(false);
  const [busy, setBusy] = useState(false);

  const searchMembers = useCallback(async (search) => {
    const { data } = await axiosInstance.get('/members/options', { params: { search, status: 'Active', limit: 12 } });
    return data.data || [];
  }, []);

  const submit = async (event) => {
    event.preventDefault();
    if (busy || (replacement && !confirmReplace) || (source && !confirmMove)) return;
    setBusy(true);
    setError('');
    setNeedsActivation(false);
    try {
      const { data } = await axiosInstance.post(`/cellgroups/${group.id}/leader`, {
        member_id: Number(memberId), reason: reason.trim(),
        ...(confirmReplace && { replace_user_ids: replacement.map((leader) => leader.user_id) }),
        ...(confirmMove && { confirm_source_group_id: source.source_group_id }),
      });
      onAssigned(data.data.leaders);
    } catch (err) {
      const failure = err.response?.data?.error;
      if (failure?.code === 'LEADER_REPLACEMENT_REQUIRED') {
        setReplacement(failure.details.leaders);
        setConfirmReplace(false);
      } else if (failure?.code === 'LEADER_TRANSFER_REQUIRED') {
        setSource(failure.details);
        setConfirmMove(false);
      } else {
        setNeedsActivation(failure?.code === 'ACTIVATION_REQUIRED');
      }
      setError(apiErrorMessage(err, 'Could not assign the cell group leader.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <ModalDialog open onClose={busy ? undefined : onClose} title="Assign cell group leader" subtitle={group.name} maxWidth={510}>
      <form onSubmit={submit} style={{ display: 'grid', gap: 14 }} aria-busy={busy}>
        {!!group.leaders?.length && <p style={{ margin: 0, overflowWrap: 'anywhere' }}>Current assignments: {group.leaders.map((leader) => leader.name).join(', ')}.</p>}
        <SearchableMemberPicker searchMembers={searchMembers} ariaLabel="Find an active member to lead" value={memberId} disabled={busy} onChange={(id) => {
          setMemberId(id);
          setReplacement(null);
          setSource(null);
          setConfirmReplace(false);
          setConfirmMove(false);
          setError('');
          setNeedsActivation(false);
        }} />
        <label style={{ display: 'grid', gap: 5, fontWeight: 600 }}>Reason for assignment
          <textarea value={reason} onChange={(event) => setReason(event.target.value)} minLength={5} maxLength={500} rows={2} required />
        </label>
        {replacement && <label style={{ overflowWrap: 'anywhere' }}>
          <input type="checkbox" checked={confirmReplace} onChange={(event) => setConfirmReplace(event.target.checked)} /> Replace {replacement.map((leader) => leader.name).join(', ')} as leader of this cell group.
        </label>}
        {source && <label style={{ overflowWrap: 'anywhere' }}>
          <input type="checkbox" checked={confirmMove} onChange={(event) => setConfirmMove(event.target.checked)} /> Move this member from leadership of {source.source_group_name}.
        </label>}
        {error && <p role="alert" style={{ color: '#b91c1c', margin: 0 }}>{error}</p>}
        {needsActivation && <Link to="/users">Open Users to manage member activation</Link>}
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'flex-end', gap: 8 }}>
          <button type="button" className="mcc-btn-secondary" disabled={busy} onClick={onClose}>Cancel</button>
          <button type="submit" className="mcc-btn-primary" disabled={busy || !memberId || reason.trim().length < 5 || (replacement && !confirmReplace) || (source && !confirmMove)}>
            {busy ? 'Saving…' : 'Assign leader'}
          </button>
        </div>
      </form>
    </ModalDialog>
  );
}
