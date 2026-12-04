import { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import axiosInstance from '../../api/axiosInstance';
import { useAuth } from '../../context/AuthContext';
import { useConfirmation } from '../../context/ConfirmationContext';
import useIsMobile from '../../hooks/useIsMobile';
import { cellGroupPageTitle } from '../../utils/roleDisplay';
import MonoIcon from '../../components/common/MonoIcon';
import IconActionButton from '../../components/common/IconActionButton';
import CellMeetingsPanel from '../../components/cellgroups/CellMeetingsPanel';
import AssignCellGroupLeaderDialog from '../../components/cellgroups/AssignCellGroupLeaderDialog';

const EMPTY_FORM = { name: '', area: '' };
const groupLeaderLabel = (group) => (group.leaders || [])
  .map(({ name, is_active }) => is_active ? name : `${name} (inactive login)`).join(', ') || 'Unassigned';

export default function CellGroupsPage() {
  const navigate = useNavigate();
  const { hasPermission, user, activeLeaderScopeKey } = useAuth();
  const { confirm } = useConfirmation();
  const isMobile = useIsMobile();
  const isCellGroupLeader = user?.roleName === 'Cell Group Leader'
    || (user?.roleName === 'Leader' && String(activeLeaderScopeKey || '').startsWith('cell_group:'));
  const canCreate = hasPermission('cell_groups', 'create') && !isCellGroupLeader;
  const canUpdate = hasPermission('cell_groups', 'update') && !isCellGroupLeader;
  const canDelete = hasPermission('cell_groups', 'delete') && !isCellGroupLeader;
  const canAssignLeader = user?.roleName === 'System Admin' && canUpdate;

  const [groups,    setGroups]    = useState([]);
  const [members,   setMembers]   = useState([]);
  const [loading,   setLoading]   = useState(true);
  const [memberLoading, setMemberLoading] = useState(false);
  const [memberPage, setMemberPage] = useState(1);
  const [memberTotal, setMemberTotal] = useState(0);
  const [search,    setSearch]    = useState('');
  const [memberSearch, setMemberSearch] = useState('');
  const [memberAction, setMemberAction] = useState('');
  const [assignSearch, setAssignSearch] = useState('');
  const [assignResults, setAssignResults] = useState([]);
  const [assignLoading, setAssignLoading] = useState(false);
  const [assigningId, setAssigningId] = useState(null);
  const [leaderTarget, setLeaderTarget] = useState(null);

  // Modal state
  const [modal,     setModal]     = useState(null); // null | 'add' | 'edit'
  const [selected,  setSelected]  = useState(null);
  const [form,      setForm]      = useState(EMPTY_FORM);
  const [saving,    setSaving]    = useState(false);
  const [formError, setFormError] = useState('');

  // Delete confirm state
  const [delTarget, setDelTarget] = useState(null);
  const [deleting,  setDeleting]  = useState(false);
  const [delError,  setDelError]  = useState('');

  // Toast
  const [toast,     setToast]     = useState(null);
  const memberRequestId = useRef(0);

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await axiosInstance.get('/cellgroups');
      setGroups(res.data.data || []);
    } catch {
      showToast('Failed to load cell groups.', 'error');
    } finally {
      setLoading(false);
    }
  }, [activeLeaderScopeKey]);

  useEffect(() => { load(); }, [load]);

  const loadMembers = useCallback(async ({ page = 1, append = false } = {}) => {
    const requestId = ++memberRequestId.current;
    if (!isCellGroupLeader) {
      setMembers([]);
      setMemberTotal(0);
      setMemberPage(1);
      setMemberLoading(false);
      return;
    }
    setMemberLoading(true);
    setMemberAction('');
    if (!append) {
      setMembers([]);
      setMemberTotal(0);
      setMemberPage(1);
    }
    try {
      const params = { page, limit: 100 };
      const normalizedSearch = memberSearch.trim();
      if (normalizedSearch) params.search = normalizedSearch;
      const res = await axiosInstance.get('/members', { params });
      if (requestId !== memberRequestId.current) return;

      const data = res.data.data || {};
      const nextMembers = data.members || [];
      setMembers((current) => {
        if (!append) return nextMembers;
        const existingIds = new Set(current.map((member) => member.id));
        return [...current, ...nextMembers.filter((member) => !existingIds.has(member.id))];
      });
      setMemberPage(page);
      setMemberTotal(Number(data.total) || 0);
    } catch (err) {
      if (requestId === memberRequestId.current) {
        setMemberAction(err.response?.data?.message || 'Failed to load cell group members.');
      }
    } finally {
      if (requestId === memberRequestId.current) setMemberLoading(false);
    }
  }, [activeLeaderScopeKey, isCellGroupLeader, memberSearch]);

  useEffect(() => {
    const timer = setTimeout(() => loadMembers(), memberSearch.trim() ? 250 : 0);
    return () => clearTimeout(timer);
  }, [loadMembers]);

  const handleUnassignMember = async (member) => {
    const name = `${member.first_name || ''} ${member.last_name || ''}`.trim() || 'this member';
    if (!(await confirm({
      title: 'Unassign member?',
      message: `Unassign ${name} from your cell group?`,
      confirmLabel: 'Unassign member',
      tone: 'warning',
    }))) return;
    setMemberAction('');
    try {
      await axiosInstance.patch(`/members/${member.id}/unassign-scope`);
      showToast('Member unassigned from your cell group.');
      loadMembers();
      load();
    } catch (err) {
      setMemberAction(err.response?.data?.message || 'Failed to unassign member.');
    }
  };

  useEffect(() => {
    if (!isCellGroupLeader) return;
    const q = assignSearch.trim();
    setMemberAction('');
    if (!q) {
      setAssignResults([]);
      return;
    }
    const timer = setTimeout(async () => {
      setAssignLoading(true);
      try {
        const res = await axiosInstance.get(`/members/scope/search?search=${encodeURIComponent(q)}&limit=12`);
        setAssignResults(res.data.data || []);
      } catch (err) {
        setAssignResults([]);
        setMemberAction(err.response?.data?.message || 'Failed to search assignable members.');
      } finally {
        setAssignLoading(false);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [assignSearch, isCellGroupLeader]);

  const handleAssignMember = async (member) => {
    setAssigningId(member.id);
    setMemberAction('');
    try {
      await axiosInstance.post('/members/scope/assign', { member_id: member.id });
      setAssignSearch('');
      setAssignResults([]);
      showToast('Member added to your cell group.');
      loadMembers();
      load();
    } catch (err) {
      setMemberAction(err.response?.data?.message || 'Failed to add member.');
    } finally {
      setAssigningId(null);
    }
  };

  // ── Modal helpers ────────────────────────────────────────────
  const openAdd = () => {
    setForm(EMPTY_FORM);
    setFormError('');
    setModal('add');
  };

  const openEdit = (g) => {
    setSelected(g);
    setForm({ name: g.name || '', area: g.area || '' });
    setFormError('');
    setModal('edit');
  };

  const closeModal = () => {
    setModal(null);
    setSelected(null);
    setForm(EMPTY_FORM);
    setFormError('');
  };

  // ── Submit ───────────────────────────────────────────────────
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) { setFormError('Name is required.'); return; }
    setSaving(true);
    setFormError('');
    try {
      if (modal === 'add') {
        await axiosInstance.post('/cellgroups', form);
        showToast('Cell group created.');
      } else {
        await axiosInstance.put(`/cellgroups/${selected.id}`, form);
        showToast('Cell group updated.');
      }
      closeModal();
      load();
    } catch (err) {
      setFormError(err.response?.data?.message || 'Something went wrong.');
    } finally {
      setSaving(false);
    }
  };

  // ── Archive ──────────────────────────────────────────────────
  const handleDelete = async () => {
    setDeleting(true);
    setDelError('');
    try {
      await axiosInstance.patch(`/cellgroups/${delTarget.id}/archive`);
      showToast('Cell group archived. It can be restored from Archives.');
      setDelTarget(null);
      load();
    } catch (err) {
      setDelError(err.response?.data?.message || 'Could not archive this cell group.');
    } finally {
      setDeleting(false);
    }
  };

  // ── Filtered list ────────────────────────────────────────────
  const filtered = groups.filter(g =>
    g.name?.toLowerCase().includes(search.toLowerCase()) ||
    g.area?.toLowerCase().includes(search.toLowerCase())
  );
  const filteredMembers = members;

  const activeCellGroupId = String(activeLeaderScopeKey || '').startsWith('cell_group:')
    ? Number(String(activeLeaderScopeKey).slice('cell_group:'.length))
    : null;
  const activeCellGroup = groups.find((group) => Number(group.id) === activeCellGroupId);
  const cgTitle = cellGroupPageTitle(activeCellGroup?.name || user?.leadsCellGroupName || groups[0]?.name);

  if (isCellGroupLeader) {
    return (
      <div style={{ ...S.page, padding: isMobile ? '16px 12px' : '32px' }}>
        <div style={S.pageHeader}>
          <div>
            <h1 className="workspace-page-title" style={S.pageTitle}>{cgTitle}</h1>
            <p style={S.pageSubtitle}>Manage your assigned cell group roster</p>
          </div>
          <div style={S.statCard}>
            <span style={S.statNum}>{memberTotal}</span>
            <span style={S.statLabel}>Members</span>
          </div>
        </div>

        <div style={{ ...S.tableWrap, padding: isMobile ? 16 : 20, marginBottom: 20, overflow: 'visible' }}>
          <div style={{ fontSize: 13, fontWeight: 700, color: '#005599', marginBottom: 10, textTransform: 'uppercase', letterSpacing: 0.4 }}>
            Add Member to Cell Group
          </div>
          <div style={{ position: 'relative' }}>
            <input
              value={assignSearch}
              onChange={e => setAssignSearch(e.target.value)}
              placeholder="Search unassigned members..."
              style={{ ...S.search, paddingLeft: 14 }}
            />
          </div>
          {assignLoading && <div style={{ marginTop: 8, fontSize: 13, color: 'var(--mcc-secondary, #52647a)' }}>Searching...</div>}
          {assignSearch.trim() && !assignLoading && assignResults.length === 0 && (
            <div style={{ marginTop: 8, fontSize: 13, color: '#94a3b8' }}>No assignable members found.</div>
          )}
          {assignResults.length > 0 && (
            <div style={{ marginTop: 12, border: '1px solid var(--mcc-border, #e2e8f0)', borderRadius: 10, overflow: 'hidden' }}>
              {assignResults.map((m, i) => (
                <div
                  key={m.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 12,
                    padding: '11px 14px',
                    background: i % 2 === 0 ? 'var(--mcc-surface, #fff)' : '#f8fafc',
                    borderBottom: i < assignResults.length - 1 ? '1px solid #f1f5f9' : 'none',
                  }}
                >
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 700, color: 'var(--mcc-ink, #0f172a)', fontSize: 14 }}>{m.last_name}, {m.first_name}</div>
                    <div style={{ fontSize: 12, color: 'var(--mcc-secondary, #52647a)' }}>{m.group?.name || 'No group'} {m.phone ? `- ${m.phone}` : ''}</div>
                  </div>
                  <button
                    onClick={() => handleAssignMember(m)}
                    disabled={assigningId === m.id}
                    style={{ ...S.editBtn, opacity: assigningId === m.id ? 0.7 : 1 }}
                  >
                    {assigningId === m.id ? 'Adding...' : 'Add'}
                  </button>
                </div>
              ))}
            </div>
          )}
          {memberAction && <div style={{ ...S.errorBox, margin: '12px 0 0' }}>{memberAction}</div>}
        </div>

        <div style={S.toolbar}>
          <div style={{ position: 'relative', flex: 1, minWidth: 0 }}>
            <input
              value={memberSearch}
              onChange={e => setMemberSearch(e.target.value)}
              placeholder="Search cell group members..."
              style={{ ...S.search, paddingLeft: 14 }}
            />
          </div>
          <span style={S.resultCount}>Showing {filteredMembers.length} of {memberTotal} members</span>
        </div>

        <div style={S.tableWrap}>
          <div style={S.tableScroll}>
            <table style={S.table}>
              <thead>
                <tr>
                  <th style={S.th}>Name</th>
                  <th style={S.th}>Email</th>
                  <th style={S.th}>Phone</th>
                  <th style={S.th}>Group</th>
                  <th style={{ ...S.th, textAlign: 'right' }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {memberLoading && members.length === 0 ? (
                  <tr><td colSpan={5} style={S.centerCell}>Loading members...</td></tr>
                ) : filteredMembers.length === 0 ? (
                  <tr><td colSpan={5} style={S.centerCell}>No members found.</td></tr>
                ) : filteredMembers.map(m => (
                  <tr key={m.id} style={S.tr}>
                    <td style={S.td}>
                      <strong style={{ color: 'var(--mcc-ink, #0f172a)' }}>{m.last_name}, {m.first_name}</strong>
                    </td>
                    <td style={S.td}>{m.email || '-'}</td>
                    <td style={S.td}>{m.phone || '-'}</td>
                    <td style={S.td}>{m.group?.name || '-'}</td>
                    <td style={{ ...S.td, textAlign: 'right' }}>
                      <button onClick={() => handleUnassignMember(m)} style={S.deleteBtn}>Unassign</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {memberLoading && members.length > 0 && (
          <div style={{ ...S.centerCell, marginTop: 12 }}>Loading more members…</div>
        )}
        {!memberLoading && members.length < memberTotal && (
          <div style={{ display: 'flex', justifyContent: 'center', marginTop: 16 }}>
            <button
              type="button"
              onClick={() => loadMembers({ page: memberPage + 1, append: true })}
              style={S.editBtn}
            >
              Load more members
            </button>
          </div>
        )}

        {toast && (
          <div style={{ ...S.toast, background: toast.type === 'error' ? '#dc2626' : '#005599' }}>
            {toast.msg}
          </div>
        )}
      </div>
    );
  }

  return (
    <div style={{ ...S.page, padding: isMobile ? '16px 12px' : '32px' }}>

      {/* ── Header ── */}
      <div style={S.pageHeader}>
        <div>
          <h1 className="workspace-page-title" style={S.pageTitle}>Cell Groups</h1>
          <p style={S.pageSubtitle}>Manage church cell groups and their areas</p>
        </div>
        {canCreate && (
          <button onClick={openAdd} style={S.addBtn}>
            + New Cell Group
          </button>
        )}
      </div>

      {/* ── Stats bar ── */}
      <div style={S.statsRow}>
        <div style={S.statCard}>
          <span style={S.statNum}>{groups.length}</span>
          <span style={S.statLabel}>Total Groups</span>
        </div>
        <div style={S.statCard}>
          <span style={S.statNum}>{[...new Set(groups.map(g => g.area).filter(Boolean))].length}</span>
          <span style={S.statLabel}>Areas</span>
        </div>
      </div>

      {/* ── Search ── */}
      <div style={S.toolbar}>
        <div style={{ position: 'relative', flex: 1, minWidth: 0 }}>
          <span style={S.searchIcon}><MonoIcon name="search" size={15} /></span>
          <input
            type="text"
            placeholder="Search by name or area…"
            value={search}
            onChange={e => setSearch(e.target.value)}
            style={S.search}
          />
          {search && (
            <button onClick={() => setSearch('')} style={S.clearSearch}><MonoIcon name="close" size={13} /></button>
          )}
        </div>
        <span style={S.resultCount}>
          {filtered.length} of {groups.length} groups
        </span>
      </div>

      {/* ── Table (desktop) / Cards (mobile) ── */}
      {loading ? (
        <div style={{ ...S.tableWrap, padding: '48px 0' }}>
          <div style={S.empty}>
            <div style={S.spinner} />
            <p>Loading…</p>
          </div>
        </div>
      ) : filtered.length === 0 ? (
        <div style={S.tableWrap}>
          <div style={S.empty}>
            <div style={S.emptyIcon}><MonoIcon name="home" size={32} /></div>
            <p style={S.emptyTitle}>{search ? 'No results found' : 'No cell groups yet'}</p>
            <p style={S.emptyHint}>
              {search ? 'Try a different search term.' : canCreate ? 'Click "+ New Cell Group" to add the first one.' : 'No cell groups have been created.'}
            </p>
          </div>
        </div>
      ) : isMobile ? (
        /* ── Mobile card list ── */
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {filtered.map((g) => (
            <div key={g.id} style={{
              background: 'var(--mcc-surface, #fff)', border: '1px solid var(--mcc-border, #e2e8f0)', borderRadius: 'var(--mcc-radius, 16px)',
              padding: '16px', boxShadow: '0 1px 4px rgba(0,0,0,0.05)',
            }}>
              {/* Top row: avatar + name + member count badge */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 10 }}>
                <div style={{ ...S.groupAvatar, width: 44, height: 44, fontSize: 17, flexShrink: 0 }}>
                  {g.name?.charAt(0).toUpperCase()}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--mcc-ink, #0f172a)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {g.name}
                  </div>
                  {g.area
                    ? <span style={{ ...S.areaBadge, marginTop: 3, display: 'inline-block' }}>{g.area}</span>
                    : <span style={{ fontSize: 12, color: '#cbd5e1' }}>No area</span>
                  }
                  <div style={{ fontSize: 13, overflowWrap: 'anywhere', marginTop: 4 }}>Leader: {groupLeaderLabel(g)}</div>
                </div>
                {/* Member count — prominent on mobile */}
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', background: '#eff6ff', borderRadius: 10, padding: '6px 12px', flexShrink: 0 }}>
                  <span style={{ fontSize: 20, fontWeight: 800, color: '#1d4ed8', lineHeight: 1 }}>{g.memberCount ?? 0}</span>
                  <span style={{ fontSize: 10, color: '#3b82f6', fontWeight: 600, marginTop: 2 }}>Members</span>
                </div>
              </div>
              {/* Action buttons */}
              {(canUpdate || canDelete) && (
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', borderTop: '1px solid #f1f5f9', paddingTop: 10 }}>
                  {canAssignLeader && <button type="button" className="mcc-btn-secondary" onClick={() => setLeaderTarget(g)}>Assign leader</button>}
                  {canUpdate && (
                    <button onClick={() => openEdit(g)} style={{ ...S.editBtn, flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4 }}>
                      <MonoIcon name="edit" size={14} /> Edit
                    </button>
                  )}
                  {canDelete && (
                    <button onClick={() => { setDelTarget(g); setDelError(''); }} style={{ ...S.deleteBtn, flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4 }}>
                      <MonoIcon name="archive" size={14} /> Archive
                    </button>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      ) : (
        /* ── Desktop table ── */
        <div style={S.tableWrap}>
          <div style={S.tableScroll}><table style={S.table}>
            <thead>
              <tr>
                <th style={S.th}>#</th>
                <th style={S.th}>Name</th>
                <th style={S.th}>Area</th>
                <th style={S.th}>Leader</th>
                <th style={S.th}>Members</th>
                {(canUpdate || canDelete) && <th style={{ ...S.th, textAlign: 'right' }}>Actions</th>}
              </tr>
            </thead>
            <tbody>
              {filtered.map((g, i) => (
                <tr key={g.id} style={S.tr}>
                  <td style={S.td}><span style={S.rowNum}>{i + 1}</span></td>
                  <td style={S.td}>
                    <div style={S.groupNameRow}>
                      <div style={S.groupAvatar}>{g.name?.charAt(0).toUpperCase()}</div>
                      <span style={S.groupName}>{g.name}</span>
                    </div>
                  </td>
                  <td style={S.td}>
                    {g.area ? <span style={S.areaBadge}>{g.area}</span> : <span style={S.noArea}>—</span>}
                  </td>
                  <td style={{ ...S.td, overflowWrap: 'anywhere' }}>{groupLeaderLabel(g)}</td>
                  <td style={S.td}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, background: '#eff6ff', color: '#1d4ed8', borderRadius: 20, padding: '3px 10px', fontSize: 12, fontWeight: 700 }}>
                      {g.memberCount ?? 0}
                    </span>
                  </td>
                  {(canUpdate || canDelete) && (
                    <td style={{ ...S.td, textAlign: 'right' }}>
                      <div className="mcc-icon-action-group" style={{ justifyContent: 'flex-end' }}>
                        {canAssignLeader && <button type="button" className="mcc-btn-secondary" onClick={() => setLeaderTarget(g)}>Assign leader</button>}
                        {canUpdate && <IconActionButton icon="edit" label="Edit" title="Edit cell group" tone="primary" onClick={() => openEdit(g)} />}
                        {canDelete && <IconActionButton icon="archive" label="Archive" title="Archive cell group" tone="danger" onClick={() => { setDelTarget(g); setDelError(''); }} />}
                      </div>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table></div>
        </div>
      )}

      {leaderTarget && <AssignCellGroupLeaderDialog group={leaderTarget} onClose={() => setLeaderTarget(null)} onAssigned={(leaders) => {
        setGroups((current) => current.map((group) => group.id === leaderTarget.id ? { ...group, leaders } : group));
        void load();
        showToast('Cell group leader updated.');
        setLeaderTarget(null);
      }} />}

      {/* ── Add / Edit Modal ── */}
      {isCellGroupLeader && (
        <div style={{ ...S.tableWrap, marginTop: 24 }}>
          <div style={{ padding: isMobile ? '16px' : '20px 24px', borderBottom: '1px solid var(--mcc-border, #e2e8f0)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'center', flexWrap: 'wrap', marginBottom: 14 }}>
              <div>
                <h2 style={{ margin: 0, fontSize: 18, color: 'var(--mcc-ink, #0f172a)' }}>My Cell Group Members</h2>
                <p style={{ margin: '4px 0 0', fontSize: 13, color: 'var(--mcc-secondary, #52647a)' }}>
                  {filteredMembers.length} of {members.length} members
                </p>
              </div>
              <input
                value={memberSearch}
                onChange={e => setMemberSearch(e.target.value)}
                placeholder="Search members..."
                style={{ ...S.search, maxWidth: 280 }}
              />
            </div>
            {memberAction && <div style={{ ...S.errorBox, margin: 0 }}>{memberAction}</div>}
          </div>
          <div style={S.tableScroll}>
            <table style={S.table}>
              <thead>
                <tr>
                  <th style={S.th}>Name</th>
                  <th style={S.th}>Email</th>
                  <th style={S.th}>Phone</th>
                  <th style={{ ...S.th, textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {memberLoading ? (
                  <tr><td colSpan={4} style={S.centerCell}>Loading members...</td></tr>
                ) : filteredMembers.length === 0 ? (
                  <tr><td colSpan={4} style={S.centerCell}>No members found.</td></tr>
                ) : filteredMembers.map(m => (
                  <tr key={m.id} style={S.tr}>
                    <td style={S.td}>
                      <strong style={{ color: 'var(--mcc-ink, #0f172a)' }}>{m.last_name}, {m.first_name}</strong>
                    </td>
                    <td style={S.td}>{m.email || '-'}</td>
                    <td style={S.td}>{m.phone || '-'}</td>
                    <td style={{ ...S.td, textAlign: 'right' }}>
                      <div className="mcc-icon-action-group" style={{ justifyContent: 'flex-end' }}>
                        <IconActionButton icon="edit" label="Edit" title="Edit member" tone="primary" onClick={() => navigate(`/members/${m.id}/edit`)} />
                        <IconActionButton icon="userMinus" label="Remove" title="Remove from cell group" tone="danger" onClick={() => handleUnassignMember(m)} />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {groups.length > 0 && (
        <CellMeetingsPanel groups={groups} canUpdate={hasPermission('cell_groups', 'update')} />
      )}

      {modal && (
        <div style={S.overlay} onClick={closeModal}>
          <div style={S.modal} onClick={e => e.stopPropagation()}>
            <div style={S.modalHeader}>
              <h2 style={S.modalTitle}>
                {modal === 'add' ? '+ New Cell Group' : 'Edit Cell Group'}
              </h2>
              <button onClick={closeModal} style={S.closeBtn}><MonoIcon name="close" size={14} /></button>
            </div>

            {formError && (
              <div style={S.errorBox}><MonoIcon name="warning" size={14} /> {formError}</div>
            )}

            <form onSubmit={handleSubmit} style={S.modalForm}>
              <div style={S.field}>
                <label style={S.label}>Group Name <span style={{ color: '#ef4444' }}>*</span></label>
                <input
                  type="text"
                  maxLength={100}
                  value={form.name}
                  onChange={e => { setForm({ ...form, name: e.target.value }); setFormError(''); }}
                  placeholder="e.g. Victory Cell Group"
                  required
                  autoFocus
                  style={S.input}
                />
              </div>

              <div style={S.field}>
                <label style={S.label}>Area <span style={S.optional}>(optional)</span></label>
                <input
                  type="text"
                  maxLength={100}
                  value={form.area}
                  onChange={e => setForm({ ...form, area: e.target.value })}
                  placeholder="e.g. Parañaque, BGC, Alabang"
                  style={S.input}
                />
              </div>

              <div style={S.modalFooter}>
                <button type="button" onClick={closeModal} style={S.cancelBtn}>
                  Cancel
                </button>
                <button type="submit" disabled={saving} style={{ ...S.saveBtn, opacity: saving ? 0.8 : 1 }}>
                  {saving
                    ? <><span style={S.btnSpinner} /> Saving…</>
                    : modal === 'add' ? 'Create Group' : 'Save Changes'
                  }
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Archive Confirm Modal ── */}
      {delTarget && (
        <div style={S.overlay} onClick={() => !deleting && setDelTarget(null)}>
          <div style={{ ...S.modal, maxWidth: '400px' }} onClick={e => e.stopPropagation()}>
            <div style={S.modalHeader}>
              <h2 style={{ ...S.modalTitle, color: '#dc2626' }}>Archive Cell Group</h2>
              <button onClick={() => setDelTarget(null)} style={S.closeBtn} disabled={deleting}><MonoIcon name="close" size={14} /></button>
            </div>

            <div style={S.delBody}>
              <div style={S.delIcon}><MonoIcon name="archive" size={30} /></div>
              <p style={S.delText}>
                Archive <strong>"{delTarget.name}"</strong>?
              </p>
              <p style={S.delHint}>
                This hides the group from active lists. Its history is retained and it can be restored from Archives. Reassign current members and leaders first.
              </p>
              {delError && <div style={S.errorBox}><MonoIcon name="warning" size={14} /> {delError}</div>}
            </div>

            <div style={S.modalFooter}>
              <button onClick={() => setDelTarget(null)} style={S.cancelBtn} disabled={deleting}>
                Cancel
              </button>
              <button onClick={handleDelete} disabled={deleting} style={{ ...S.saveBtn, background: '#dc2626' }}>
                {deleting ? <><span style={S.btnSpinner} /> Archiving…</> : 'Archive cell group'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Toast ── */}
      {toast && (
        <div style={{ ...S.toast, background: toast.type === 'error' ? '#dc2626' : '#005599' }}>
          <MonoIcon name={toast.type === 'error' ? 'warning' : 'check'} size={14} /> {toast.msg}
        </div>
      )}

      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
        @keyframes slideIn { from { opacity:0; transform:translateY(-8px); } to { opacity:1; transform:translateY(0); } }
        table tr:hover td { background: #f0f6ff !important; }
        table { width: 100%; border-collapse: collapse; }
        @media (max-width: 768px) {
          table td, table th { font-size: 12px !important; padding: 8px 10px !important; white-space: nowrap; }
        }
        @media (max-width: 480px) {
          table td, table th { font-size: 11px !important; padding: 6px 8px !important; }
        }
      `}</style>
    </div>
  );
}

const S = {
  page:        { padding: '32px', fontFamily: "'Inter',-apple-system,BlinkMacSystemFont,sans-serif" },

  pageHeader:  { display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '24px', flexWrap: 'wrap', gap: '12px' },
  pageTitle:   { fontSize: '26px', fontWeight: '800', color: 'var(--mcc-ink, #0f172a)', margin: '0 0 4px', letterSpacing: '-0.3px' },
  pageSubtitle:{ fontSize: '14px', color: 'var(--mcc-secondary, #52647a)', margin: 0 },

  addBtn:      { background: 'linear-gradient(135deg,#003d70,#005599,#13B5EA)', color: 'var(--mcc-surface, #fff)', border: 'none', borderRadius: '10px', padding: '11px 20px', fontSize: '14px', fontWeight: '700', cursor: 'pointer', whiteSpace: 'nowrap', letterSpacing: '0.2px' },

  statsRow:    { display: 'flex', gap: '16px', marginBottom: '24px' },
  statCard:    { background: 'var(--mcc-surface, #fff)', border: '1px solid var(--mcc-border, #e2e8f0)', borderRadius: 'var(--mcc-radius, 16px)', padding: '16px 24px', display: 'flex', flexDirection: 'column', gap: '4px', minWidth: '120px' },
  statNum:     { fontSize: '28px', fontWeight: '800', color: '#005599', lineHeight: 1 },
  statLabel:   { fontSize: '12px', color: 'var(--mcc-secondary, #52647a)', fontWeight: '600', letterSpacing: '0.4px', textTransform: 'uppercase' },

  toolbar:     { display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px', flexWrap: 'wrap' },
  searchIcon:  { position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', fontSize: '14px', opacity: 0.5, pointerEvents: 'none' },
  search:      { padding: '10px 36px 10px 36px', border: '1.5px solid #e2e8f0', borderRadius: '10px', fontSize: '14px', outline: 'none', width: '100%', minWidth: 0, color: 'var(--mcc-ink, #0f172a)', background: '#fafbfc' },
  clearSearch: { position: 'absolute', right: '10px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', fontSize: '12px', cursor: 'pointer', color: '#94a3b8', padding: '2px 4px' },
  resultCount: { fontSize: '13px', color: '#94a3b8', whiteSpace: 'nowrap' },

  tableWrap:   { background: 'var(--mcc-surface, #fff)', borderRadius: 'var(--mcc-radius, 16px)', border: '1px solid var(--mcc-border, #e2e8f0)', overflow: 'hidden', boxShadow: '0 2px 12px rgba(0,0,0,0.04)' },
  tableScroll: { overflowX: 'auto', WebkitOverflowScrolling: 'touch' },
  table:       { width: '100%', borderCollapse: 'collapse' },
  th:          { padding: '14px 20px', textAlign: 'left', fontSize: '11px', fontWeight: '700', color: 'var(--mcc-secondary, #52647a)', letterSpacing: '0.6px', textTransform: 'uppercase', background: '#f8fafc', borderBottom: '1px solid var(--mcc-border, #e2e8f0)' },
  tr:          { borderBottom: '1px solid #f1f5f9', transition: 'background 0.15s' },
  td:          { padding: '16px 20px', fontSize: '14px', color: '#374151', verticalAlign: 'middle' },
  centerCell:  { padding: '42px 20px', textAlign: 'center', color: '#94a3b8', fontSize: '14px' },

  rowNum:      { fontSize: '12px', color: '#94a3b8', fontWeight: '600' },
  groupNameRow:{ display: 'flex', alignItems: 'center', gap: '12px' },
  groupAvatar: { width: '36px', height: '36px', borderRadius: '50%', background: 'linear-gradient(135deg,#005599,#13B5EA)', color: 'var(--mcc-surface, #fff)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: '800', fontSize: '15px', flexShrink: 0 },
  groupName:   { fontWeight: '600', color: 'var(--mcc-ink, #0f172a)' },
  areaBadge:   { background: '#e8f4fd', color: '#005599', borderRadius: '6px', padding: '3px 10px', fontSize: '12px', fontWeight: '600' },
  noArea:      { color: '#cbd5e1', fontSize: '13px' },
  dateText:    { fontSize: '13px', color: 'var(--mcc-secondary, #52647a)' },

  actionsRow:  { display: 'flex', gap: '8px', justifyContent: 'flex-end' },
  editBtn:     { background: '#e8f4fd', color: '#005599', border: 'none', borderRadius: '7px', padding: '6px 14px', fontSize: '12px', fontWeight: '600', cursor: 'pointer' },
  deleteBtn:   { background: '#fef2f2', color: '#dc2626', border: 'none', borderRadius: '7px', padding: '6px 14px', fontSize: '12px', fontWeight: '600', cursor: 'pointer' },

  empty:       { padding: '64px 32px', textAlign: 'center', color: '#94a3b8' },
  emptyIcon:   { fontSize: '40px', marginBottom: '12px' },
  emptyTitle:  { fontSize: '16px', fontWeight: '700', color: '#374151', margin: '0 0 6px' },
  emptyHint:   { fontSize: '14px', margin: 0 },
  spinner:     { width: '32px', height: '32px', border: '3px solid #e2e8f0', borderTop: '3px solid #005599', borderRadius: '50%', animation: 'spin 0.8s linear infinite', margin: '0 auto 16px' },

  // Modal
  overlay:     { position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.45)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '20px' },
  modal:       { background: 'var(--mcc-surface, #fff)', borderRadius: 'var(--mcc-radius, 16px)', width: '100%', maxWidth: '480px', boxShadow: '0 24px 64px rgba(0,0,0,0.18)', animation: 'slideIn 0.2s ease both', overflow: 'hidden' },
  modalHeader: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '24px 28px 0' },
  modalTitle:  { fontSize: '18px', fontWeight: '800', color: 'var(--mcc-ink, #0f172a)', margin: 0 },
  closeBtn:    { background: 'none', border: 'none', fontSize: '18px', cursor: 'pointer', color: '#94a3b8', padding: '4px', lineHeight: 1 },
  modalForm:   { padding: '24px 28px 0' },
  modalFooter: { display: 'flex', gap: '12px', justifyContent: 'flex-end', padding: '20px 28px 24px', borderTop: '1px solid #f1f5f9', marginTop: '24px' },

  field:       { display: 'flex', flexDirection: 'column', gap: '7px', marginBottom: '18px' },
  label:       { fontSize: '12px', fontWeight: '700', color: '#374151', letterSpacing: '0.4px', textTransform: 'uppercase' },
  optional:    { fontSize: '11px', color: '#94a3b8', fontWeight: '400', textTransform: 'none', letterSpacing: 0 },
  input:       { padding: '12px 14px', border: '1.5px solid #e2e8f0', borderRadius: '10px', fontSize: '14px', outline: 'none', color: 'var(--mcc-ink, #0f172a)', background: '#fafbfc', width: '100%', boxSizing: 'border-box', transition: 'border-color 0.2s' },

  cancelBtn:   { background: '#f1f5f9', color: '#374151', border: 'none', borderRadius: '9px', padding: '11px 20px', fontSize: '14px', fontWeight: '600', cursor: 'pointer' },
  saveBtn:     { background: 'linear-gradient(135deg,#003d70,#005599)', color: 'var(--mcc-surface, #fff)', border: 'none', borderRadius: '9px', padding: '11px 22px', fontSize: '14px', fontWeight: '700', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px' },
  btnSpinner:  { display: 'inline-block', width: '14px', height: '14px', border: '2px solid rgba(255,255,255,0.3)', borderTop: '2px solid #fff', borderRadius: '50%', animation: 'spin 0.7s linear infinite' },

  errorBox:    { background: '#fef2f2', border: '1px solid #fecaca', color: '#dc2626', borderRadius: '8px', padding: '10px 14px', fontSize: '13px', margin: '0 28px', marginTop: '12px' },

  // Delete modal
  delBody:     { padding: '20px 28px', textAlign: 'center' },
  delIcon:     { fontSize: '36px', marginBottom: '12px' },
  delText:     { fontSize: '15px', color: 'var(--mcc-ink, #0f172a)', margin: '0 0 8px', lineHeight: '1.5' },
  delHint:     { fontSize: '13px', color: '#94a3b8', margin: '0 0 16px' },

  toast:       { position: 'fixed', bottom: 'calc(68px + env(safe-area-inset-bottom, 0px) + 8px)', right: '16px', color: 'var(--mcc-surface, #fff)', borderRadius: '10px', padding: '13px 20px', fontSize: '14px', fontWeight: '600', zIndex: 9999, boxShadow: '0 8px 24px rgba(0,0,0,0.2)', animation: 'slideIn 0.25s ease both', display: 'flex', alignItems: 'center', gap: '8px' },
};
