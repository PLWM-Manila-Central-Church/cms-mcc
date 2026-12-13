import { displayAccount } from '../../utils/displayIdentity';
import { useState, useEffect, useCallback } from 'react';
import axiosInstance from '../../api/axiosInstance';
import { useAuth } from '../../context/AuthContext';
import { useConfirmation } from '../../context/ConfirmationContext';
import useIsMobile from '../../hooks/useIsMobile';
import MonoIcon from '../../components/common/MonoIcon';
import IconActionButton from '../../components/common/IconActionButton';
import ArchiveCategoriesManager from '../../components/archives/ArchiveCategoriesManager';
import SystemArchivesPanel from '../../components/archives/SystemArchivesPanel';
import { archiveDownloadName, archiveDownloadPath } from '../../utils/archiveDownload';

const STATUS_META = {
  pending:  { bg: '#fffbeb', color: '#d97706', label: 'Pending' },
  approved: { bg: '#f0fdf4', color: '#16a34a', label: 'Approved' },
  deleted:  { bg: '#f1f5f9', color: 'var(--mcc-secondary, #52647a)', label: 'Archived' },
};
const ARCHIVED_META = { bg: '#f1f5f9', color: 'var(--mcc-secondary, #52647a)', label: 'Archived' };

const VISIBILITY_META = {
  public:       { bg: '#e8f4fd', color: '#0066b3',  label: 'Public' },
  restricted:   { bg: '#fffbeb', color: '#d97706',  label: 'Restricted' },
  confidential: { bg: '#fef2f2', color: '#dc2626',  label: 'Confidential' },
};

const FILE_ICONS = {
  pdf: 'file', docx: 'document', xlsx: 'sheet', jpg: 'image', jpeg: 'image', png: 'image', mp4: 'video', mp3: 'music'
};

export default function ArchivesPage() {
  const { user, hasPermission } = useAuth();
  const { confirm } = useConfirmation();
  const isMobile   = useIsMobile();
  const canUpload  = hasPermission('archives', 'create');
  const canUpdate  = hasPermission('archives', 'update');
  const canDelete  = hasPermission('archives', 'delete');
  const canApprove = canUpdate;
  const isApprover = canApprove;
  const isAdmin    = user?.roleName === 'System Admin';
  const isFinance  = user?.roleName === 'Finance Team';
  const canUploadFinance = isFinance || canUpload;

  const [records, setRecords]       = useState([]);
  const [total, setTotal]           = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage]             = useState(1);
  const [loading, setLoading]       = useState(false);
  const [error, setError]           = useState('');

  const [categories, setCategories] = useState([]);
  const [filterCat, setFilterCat]   = useState('');
  const [filterStatus, setFilterStatus]     = useState('');
  const [filterVisible, setFilterVisible]   = useState('');
  const [search, setSearch]                 = useState('');
  const [showArchived, setShowArchived]     = useState(false);
  const [archiveView, setArchiveView]       = useState('documents');

  const [showForm, setShowForm]     = useState(false);
  const [editRecord, setEditRecord] = useState(null);
  const [form, setForm] = useState({ category_id: '', title: '', description: '', document_date: '', visibility: 'public' });
  const [selectedFile, setSelectedFile] = useState(null);
  const [saving, setSaving]         = useState(false);
  const [formError, setFormError]   = useState('');

  const [detailRecord, setDetailRecord] = useState(null);
  const [accessLogs, setAccessLogs]     = useState([]);
  const [logsLoading, setLogsLoading]   = useState(false);

  const limit = 15;

  const fetchCategories = useCallback(async () => {
    try {
      const res = await axiosInstance.get('/archives/categories');
      const nextCategories = res.data.data || [];
      setCategories(nextCategories);
      setFilterCat((current) => current && !nextCategories.some((category) => String(category.id) === String(current)) ? '' : current);
    } catch {}
  }, []);

  const fetchRecords = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const params = new URLSearchParams({ page, limit });
      if (showArchived) params.append('archived', 'true');
      if (filterCat)     params.append('category_id', filterCat);
      if (filterStatus)  params.append('status',      filterStatus);
      if (filterVisible) params.append('visibility',  filterVisible);
      if (search)        params.append('search',      search);
      const res = await axiosInstance.get(`/archives?${params}`);
      const d   = res.data.data;
      setRecords(d.records); setTotal(d.total); setTotalPages(d.total_pages);
    } catch { setError('Failed to load archive records.'); }
    finally { setLoading(false); }
  }, [page, filterCat, filterStatus, filterVisible, search, showArchived]);

  useEffect(() => { fetchCategories(); }, [fetchCategories]);
  useEffect(() => { fetchRecords(); }, [fetchRecords]);

  // Prevent body scroll when mobile detail modal is open
  useEffect(() => {
    if (isMobile && detailRecord) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => { document.body.style.overflow = ''; };
  }, [isMobile, detailRecord]);

  const resetForm = () => {
    const financeCat = isFinance ? (categories.find(c => c.name === 'Financial Records')?.id || '') : '';
    setForm({ category_id: financeCat, title: '', description: '', document_date: '', visibility: 'public' });
    setSelectedFile(null); setEditRecord(null); setFormError('');
  };

  // Finance Team can only upload to "Financial Records" category
  const filteredCategories = isFinance
    ? categories.filter(c => c.name === 'Financial Records')
    : categories;

  const openEdit = (record) => {
    setEditRecord(record);
    setForm({
      category_id:   record.category_id || '',
      title:         record.title || '',
      description:   record.description || '',
      document_date: record.document_date || '',
      visibility:    record.visibility || 'public'
    });
    setSelectedFile(null);
    setDetailRecord(null); // close detail on mobile
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmit = async (e) => {
    e.preventDefault(); setSaving(true); setFormError('');
    try {
      const formData = new FormData();
      Object.entries(form).forEach(([k, v]) => { if (v) formData.append(k, v); });
      if (selectedFile) formData.append('file', selectedFile);
      const uploadHeaders = { 'Content-Type': null };
      if (editRecord) {
        await axiosInstance.put(`/archives/${editRecord.id}`, formData, { headers: uploadHeaders });
      } else {
        if (!selectedFile) { setFormError('Please select a file to upload.'); setSaving(false); return; }
        await axiosInstance.post('/archives', formData, { headers: uploadHeaders });
      }
      setShowForm(false); resetForm(); fetchRecords();
    } catch (err) { setFormError(err.response?.data?.message || 'Failed to save record.'); }
    finally { setSaving(false); }
  };

  const handleApprove = async (id) => {
    try {
      await axiosInstance.patch(`/archives/${id}/approve`);
      fetchRecords();
      if (detailRecord?.id === id) setDetailRecord(prev => ({ ...prev, status: 'approved' }));
    } catch (err) { setError(err.response?.data?.message || 'Failed to approve.'); }
  };

  const handleArchive = async (id) => {
    if (!(await confirm({
      title: 'Archive this record?',
      message: 'This moves the record out of the active archive. Its file and version history will be retained, and an administrator can restore it later.',
      confirmLabel: 'Archive record',
    }))) return;
    try {
      await axiosInstance.patch(`/archives/${id}/archive`);
      fetchRecords();
      if (detailRecord?.id === id) setDetailRecord(null);
    } catch (err) { setError(err.response?.data?.message || 'Failed to archive record.'); }
  };

  const handleRestore = async (id) => {
    try {
      await axiosInstance.patch(`/archives/${id}/restore`);
      setShowArchived(false);
      setPage(1);
      // Let the state change trigger the effect so the request uses the active
      // archive filter instead of this render's stale `showArchived` value.
      if (detailRecord?.id === id) setDetailRecord(null);
    } catch (err) { setError(err.response?.data?.message || 'Failed to restore record.'); }
  };

  const handleRetentionHold = async (id, hold) => {
    try {
      await axiosInstance.patch(`/archives/retention/${id}`, { hold });
      setDetailRecord((prev) => (prev ? { ...prev, retention_hold: hold, retention: hold ? 'held' : 'scheduled' } : prev));
    } catch (err) { setError(err.response?.data?.message || 'The deletion hold could not be updated.'); }
  };

  const saveDownloadedFile = (data, fileName) => {
    const blob = data instanceof Blob ? data : new Blob([data]);
    const objectUrl = window.URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = objectUrl;
    anchor.download = fileName;
    anchor.style.display = 'none';
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => window.URL.revokeObjectURL(objectUrl), 1000);
  };

  const handleDownload = async (record) => {
    setError('');
    try {
      const response = await axiosInstance.get(archiveDownloadPath(record.id), { responseType: 'blob' });
      saveDownloadedFile(response.data, archiveDownloadName(record.title, record.file_type));
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to download archive file.');
    }
  };

  const handleDownloadFile = async (record, version) => {
    setError('');
    try {
      const response = await axiosInstance.get(
        archiveDownloadPath(record.id, version.id),
        { responseType: 'blob' },
      );
      saveDownloadedFile(
        response.data,
        archiveDownloadName(record.title, version.file_type, version.version_number),
      );
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to download archive version.');
    }
  };

  const openDetail = async (record) => {
    try {
      const res = await axiosInstance.get(`/archives/${record.id}`, {
        params: record.is_deleted ? { include_archived: 'true' } : undefined,
      });
      setDetailRecord(res.data.data);
      if (!record.is_deleted) {
        try { await axiosInstance.post(`/archives/${record.id}/view`); } catch { /* Keep details available if audit logging fails. */ }
      }
      if (isApprover && !record.is_deleted) {
        setLogsLoading(true);
        try {
          const logRes = await axiosInstance.get(`/archives/${record.id}/access-logs`);
          setAccessLogs(logRes.data.data);
        } catch {} finally { setLogsLoading(false); }
      }
    } catch (err) { setError(err.response?.data?.message || 'Failed to load record.'); }
  };

  const formatDate = (d) => d ? new Date(d + 'T00:00:00').toLocaleDateString('en-PH', { year: 'numeric', month: 'short', day: 'numeric' }) : '—';

  // ── Detail Panel content (shared between desktop sidebar and mobile modal) ──
  const DetailContent = () => {
    const detailStatusMeta = detailRecord.is_deleted ? ARCHIVED_META : STATUS_META[detailRecord.status] || STATUS_META.pending;
    return (
    <>
      <div style={s.detailHeader}>
        <h2 style={s.detailTitle}><MonoIcon name={FILE_ICONS[detailRecord.file_type] || 'file'} size={18} /> {detailRecord.title}</h2>
        <button onClick={() => setDetailRecord(null)} style={s.closeBtn}><MonoIcon name="close" size={14} /></button>
      </div>

      <div style={s.detailBody}>
        <div style={s.detailRow}>
          <span style={s.detailLabel}>Category</span>
          <span style={s.detailValue}>{detailRecord.category?.name}</span>
        </div>
        <div style={s.detailRow}>
          <span style={s.detailLabel}>Document Date</span>
          <span style={s.detailValue}>{formatDate(detailRecord.document_date)}</span>
        </div>
        <div style={s.detailRow}>
          <span style={s.detailLabel}>File Type</span>
          <span style={s.detailValue}>{detailRecord.file_type?.toUpperCase()}</span>
        </div>
        <div style={s.detailRow}>
          <span style={s.detailLabel}>Visibility</span>
          <span style={{ ...s.badge, ...(() => { const vm = VISIBILITY_META[detailRecord.visibility]; return { background: vm?.bg, color: vm?.color }; })() }}>
            {VISIBILITY_META[detailRecord.visibility]?.label}
          </span>
        </div>
        <div style={s.detailRow}>
          <span style={s.detailLabel}>Status</span>
          <span style={{ ...s.badge, background: detailStatusMeta.bg, color: detailStatusMeta.color }}>
            {detailStatusMeta.label}
          </span>
        </div>
        <div style={s.detailRow}>
          <span style={s.detailLabel}>Uploaded by</span>
          <span style={s.detailValue}>{displayAccount(detailRecord.uploadedByUser?.email)}</span>
        </div>
        {detailRecord.approvedByUser && (
          <div style={s.detailRow}>
            <span style={s.detailLabel}>Approved by</span>
            <span style={s.detailValue}>{displayAccount(detailRecord.approvedByUser?.email)}</span>
          </div>
        )}
        {detailRecord.description && (
          <div style={s.detailDesc}>{detailRecord.description}</div>
        )}

        {!detailRecord.is_deleted && <button onClick={() => handleDownload(detailRecord)} style={s.downloadBtn}>
          <MonoIcon name="download" size={15} /> Download File
        </button>}

        {detailRecord.ArchiveVersions?.length > 0 && (
          <div style={s.versionsSection}>
            <div style={s.sectionTitle}>Version History ({detailRecord.ArchiveVersions.length})</div>
            {detailRecord.ArchiveVersions.map(v => (
              <div key={v.id} style={s.versionRow}>
                <span style={s.versionNum}>v{v.version_number}</span>
                <span style={s.versionMeta}>{v.file_type?.toUpperCase()} · {displayAccount(v.uploadedByUser?.email)}</span>
                {!detailRecord.is_deleted && <IconActionButton icon="download" label="Download" title="Download version" tone="primary" size="xs" onClick={() => handleDownloadFile(detailRecord, v)} />}
              </div>
            ))}
          </div>
        )}

        {/* Actions */}
        {detailRecord.is_deleted && (
          <p style={{ margin: '0 0 10px', fontSize: 12, color: '#52647a' }}>
            {detailRecord.retention === 'held'
              ? 'Deletion on hold — excluded from the 60-day purge.'
              : detailRecord.days_remaining == null
                ? 'Deletion not scheduled.'
                : detailRecord.days_remaining <= 0
                  ? 'Due for permanent deletion.'
                  : `Permanently deleted in ${detailRecord.days_remaining} days.`}
          </p>
        )}
        <div style={{ ...s.detailActions, alignItems: 'center' }}>
          {!detailRecord.is_deleted && canUpdate && (detailRecord.uploaded_by === user?.id || isApprover) && (
            <IconActionButton icon="edit" label="Edit" title="Edit record" tone="neutral" onClick={() => openEdit(detailRecord)} />
          )}
          {!detailRecord.is_deleted && detailRecord.status === 'pending' && canApprove && (
            <button onClick={() => handleApprove(detailRecord.id)} style={s.approveBtn}><MonoIcon name="check" size={14} /> Approve</button>
          )}
          {isAdmin && !detailRecord.is_deleted && (
            <IconActionButton icon="archive" label="Archive record" title="Archive record" tone="danger" onClick={() => handleArchive(detailRecord.id)} />
          )}
          {isAdmin && detailRecord.is_deleted && (
            <button onClick={() => handleRetentionHold(detailRecord.id, !detailRecord.retention_hold)} style={s.editBtn}>
              {detailRecord.retention_hold ? 'Release deletion hold' : 'Hold deletion'}
            </button>
          )}
          {isAdmin && detailRecord.is_deleted && (
            <IconActionButton icon="rotateCcw" label="Restore record" title="Restore record" tone="success" onClick={() => handleRestore(detailRecord.id)} />
          )}
        </div>

        {/* Access logs */}
        {isApprover && (
          <div style={s.versionsSection}>
            <div style={s.sectionTitle}>Access Log</div>
            {logsLoading ? (
              <div style={{ color: '#94a3b8', fontSize: '13px' }}>Loading logs...</div>
            ) : accessLogs.length === 0 ? (
              <div style={{ color: '#94a3b8', fontSize: '13px' }}>No access logs yet.</div>
            ) : accessLogs.map(log => (
              <div key={log.id} style={s.logRow}>
                <span style={s.logUser}>{displayAccount(log.accessedByUser?.email)}</span>
                <span style={s.logTime}>{new Date(log.accessed_at).toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
  };

  return (
    <div className="mcc-module mcc-module-archives-page" style={s.page}>
      {showArchived && (
        <p role="note" style={{ marginBottom: 12, padding: '10px 12px', borderRadius: 10, background: '#eff6ff', border: '1px solid #cfe3f2', color: '#003d70', fontSize: 13 }}>
          Archived items are permanently deleted 60 days after archiving. Financial Records documents and items on hold are exempt.
        </p>
      )}
      <div style={{ ...s.layout, flexDirection: isMobile ? 'column' : 'row' }}>
        {/* ── LEFT PANEL ────────────────────────────────── */}
        <div style={s.leftPanel}>
          <div style={s.pageHeader}>
            <div>
              <h1 className="workspace-page-title" style={s.title}>Archives</h1>
              <p style={s.subtitle}>{archiveView === 'documents' ? `${total} ${showArchived ? 'archived' : 'active'} document records` : 'Archived application records'}</p>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 8, flexWrap: 'wrap' }}>
              {isAdmin && <div role="group" aria-label="Archive section" style={{ display: 'inline-flex', gap: 4, padding: 3, border: '1px solid #dbe4ee', borderRadius: 9 }}>
                <button type="button" aria-pressed={archiveView === 'documents'} onClick={() => { setArchiveView('documents'); setDetailRecord(null); }} style={{ ...s.pageBtn, background: archiveView === 'documents' ? '#e8f4fd' : 'transparent' }}>Documents</button>
                <button type="button" aria-pressed={archiveView === 'system'} onClick={() => { setArchiveView('system'); setDetailRecord(null); setShowForm(false); }} style={{ ...s.pageBtn, background: archiveView === 'system' ? '#e8f4fd' : 'transparent' }}>System records</button>
              </div>}
              {archiveView === 'documents' && isAdmin && <div role="group" aria-label="Document archive view" style={{ display: 'inline-flex', gap: 4, padding: 3, border: '1px solid #dbe4ee', borderRadius: 9 }}>
                <button type="button" aria-pressed={!showArchived} onClick={() => { setShowArchived(false); setPage(1); }} style={{ ...s.pageBtn, background: !showArchived ? '#e8f4fd' : 'transparent' }}>Active</button>
                <button type="button" aria-pressed={showArchived} onClick={() => { setShowArchived(true); setPage(1); }} style={{ ...s.pageBtn, background: showArchived ? '#e8f4fd' : 'transparent' }}>Archived</button>
              </div>}
              {archiveView === 'documents' && canUpdate && (
                <ArchiveCategoriesManager
                  categories={categories}
                  canManage={canUpdate}
                  canDelete={canDelete}
                  onChanged={fetchCategories}
                />
              )}
              {archiveView === 'documents' && canUploadFinance && (
                <button onClick={() => { setShowForm(!showForm); if (showForm) resetForm(); }} style={s.addBtn}>
                  {showForm ? <><MonoIcon name="close" size={14} /> Cancel</> : '+ Upload'}
                </button>
              )}
            </div>
          </div>

          {archiveView === 'system' ? <SystemArchivesPanel /> : <>
          {/* Upload / Edit form */}
          {showForm && (
            <div style={s.formCard}>
              <h3 style={s.formTitle}>{editRecord ? 'Edit Record' : 'Upload Archive Record'}</h3>
              {formError && <div style={s.errorBox}>{formError}</div>}
              <form onSubmit={handleSubmit} style={s.form}>
                <div style={s.formRow}>
                  <div style={{ ...s.field, flex: 2 }}>
                    <label htmlFor="archive-title" style={s.label}>Title *</label>
                    <input id="archive-title" value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
                      placeholder="Record title" required style={s.input} />
                  </div>
                  <div style={s.field}>
                    <label htmlFor="archive-category" style={s.label}>Category *</label>
                    <select id="archive-category" value={form.category_id} onChange={e => setForm(f => ({ ...f, category_id: e.target.value }))} required style={s.select}>
                      <option value="">— Select —</option>
                      {filteredCategories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                  </div>
                </div>
                <div style={s.formRow}>
                  <div style={s.field}>
                    <label htmlFor="archive-date" style={s.label}>Document Date</label>
                    <input id="archive-date" type="date" value={form.document_date} onChange={e => setForm(f => ({ ...f, document_date: e.target.value }))} style={s.input} />
                  </div>
                  <div style={s.field}>
                    <label htmlFor="archive-visibility" style={s.label}>Visibility</label>
                    <select id="archive-visibility" value={form.visibility} onChange={e => setForm(f => ({ ...f, visibility: e.target.value }))} style={s.select}>
                      <option value="public">Public</option>
                      <option value="restricted">Restricted</option>
                      {isApprover && <option value="confidential">Confidential</option>}
                    </select>
                  </div>
                </div>
                <div style={s.field}>
                  <label htmlFor="archive-description" style={s.label}>Description</label>
                  <textarea id="archive-description" value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                    rows={2} placeholder="Optional description..." style={{ ...s.input, resize: 'vertical' }} />
                </div>
                <div style={s.field}>
                  <label htmlFor="archive-file" style={s.label}>File {editRecord ? '(leave blank to keep current)' : '*'}</label>
                  <input id="archive-file" type="file" accept=".pdf,.docx,.xlsx,.jpg,.jpeg,.png,.mp4,.mp3"
                    onChange={e => setSelectedFile(e.target.files[0])} style={s.fileInput} />
                  {selectedFile && <span style={s.fileName}><MonoIcon name="paperclip" size={14} /> {selectedFile.name}</span>}
                </div>
                <div style={s.formActions}>
                  <button type="button" onClick={() => { setShowForm(false); resetForm(); }} style={s.cancelBtn}>Cancel</button>
                  <button type="submit" disabled={saving} style={{ ...s.submitBtn, opacity: saving ? 0.7 : 1 }}>
                    {saving ? 'Uploading...' : editRecord ? 'Update Record' : 'Upload Record'}
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Filters */}
          <div style={s.filterBar}>
            <input value={search} onChange={e => { setSearch(e.target.value); setPage(1); }}
              placeholder="Search records..." style={s.filterInput} />
            <select value={filterCat} onChange={e => { setFilterCat(e.target.value); setPage(1); }} style={s.filterSelect}>
              <option value="">All Categories</option>
              {filteredCategories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            {isApprover && (
              <select value={filterStatus} onChange={e => { setFilterStatus(e.target.value); setPage(1); }} style={s.filterSelect}>
                <option value="">All Status</option>
                <option value="pending">Pending</option>
                <option value="approved">Approved</option>
              </select>
            )}
            <select value={filterVisible} onChange={e => { setFilterVisible(e.target.value); setPage(1); }} style={s.filterSelect}>
              <option value="">All Visibility</option>
              <option value="public">Public</option>
              <option value="restricted">Restricted</option>
              {isApprover && <option value="confidential">Confidential</option>}
            </select>
          </div>

          {error && <div style={s.errorBox}>{error}</div>}

          {/* Records list */}
          {loading ? (
            <div style={s.centerCell}>Loading...</div>
          ) : records.length === 0 ? (
            <div style={s.centerCell}>No records found.</div>
          ) : (
            <div style={s.recordList}>
              {records.map(record => {
                const stMeta  = record.is_deleted ? ARCHIVED_META : STATUS_META[record.status] || STATUS_META.pending;
                const visMeta = VISIBILITY_META[record.visibility] || VISIBILITY_META.public;
                const icon    = FILE_ICONS[record.file_type] || 'file';
                const isSelected = !isMobile && detailRecord?.id === record.id;

                return (
                  <div key={record.id}
                    onClick={() => openDetail(record)}
                    style={{ ...s.recordCard, background: isSelected ? '#e8f4fd' : 'var(--mcc-surface, #fff)', borderColor: isSelected ? '#0066b3' : '#e2e8f0', cursor: 'pointer' }}>
                    <div style={s.recordTop}>
                      <span style={s.fileIcon}><MonoIcon name={icon} size={24} /></span>
                      <div style={s.recordMeta}>
                        <span style={{ ...s.badge, background: stMeta.bg, color: stMeta.color }}>{stMeta.label}</span>
                        <span style={{ ...s.badge, background: visMeta.bg, color: visMeta.color }}>{visMeta.label}</span>
                      </div>
                    </div>
                    <div style={s.recordTitle}>{record.title}</div>
                    <div style={s.recordSub}>{record.category?.name} · {formatDate(record.document_date)}</div>
                    <div style={s.recordSub}>Uploaded by {displayAccount(record.uploadedByUser?.email)}</div>

                    {showArchived && isAdmin ? (
                      <div style={s.pendingActions} onClick={e => e.stopPropagation()}>
                        <IconActionButton icon="rotateCcw" label="Restore" title="Restore record" tone="success" onClick={() => handleRestore(record.id)} />
                      </div>
                    ) : record.status === 'pending' && isApprover && (
                      <div style={{ ...s.pendingActions, alignItems: 'center' }} onClick={e => e.stopPropagation()}>
                        <button onClick={() => handleApprove(record.id)} style={s.approveBtn}><MonoIcon name="check" size={14} /> Approve</button>
                        {isAdmin && <IconActionButton icon="archive" label="Archive" title="Archive record" tone="danger" onClick={() => handleArchive(record.id)} />}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {totalPages > 1 && (
            <div style={s.pagination}>
              <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} style={s.pageBtn}>← Prev</button>
              <span style={s.pageInfo}>Page {page} of {totalPages}</span>
              <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages} style={s.pageBtn}>Next →</button>
            </div>
          )}
          </>}
        </div>

        {/* ── DESKTOP: right side detail panel ─────────── */}
        {archiveView === 'documents' && !isMobile && detailRecord && (
          <div style={s.detailPanel}>
            <DetailContent />
          </div>
        )}
      </div>

      {/* ── MOBILE: bottom-sheet modal overlay ─────────── */}
      {archiveView === 'documents' && isMobile && detailRecord && (
        <>
          {/* Backdrop */}
          <div
            onClick={() => setDetailRecord(null)}
            style={{
              position: 'fixed', inset: 0,
              background: 'rgba(11,36,71,0.45)',
              backdropFilter: 'blur(2px)',
              zIndex: 400,
            }}
          />
          {/* Sheet */}
          <div style={{
            position: 'fixed',
            left: 0, right: 0, bottom: 0,
            background: 'var(--mcc-surface, #fff)',
            borderRadius: '20px 20px 0 0',
            zIndex: 401,
            maxHeight: '85vh',
            overflowY: 'auto',
            boxShadow: '0 -8px 32px rgba(0,0,0,0.18)',
            paddingBottom: 'calc(16px + env(safe-area-inset-bottom, 0px))',
          }}>
            {/* Drag handle */}
            <div style={{ display: 'flex', justifyContent: 'center', padding: '12px 0 4px' }}>
              <div style={{ width: 40, height: 4, background: '#e2e8f0', borderRadius: 2 }} />
            </div>
            <DetailContent />
          </div>
        </>
      )}
    </div>
  );
}

const s = {
  page:           { fontFamily: "'Inter', sans-serif" },
  layout:         { display: 'flex', gap: '24px', alignItems: 'flex-start' },
  leftPanel:      { flex: 1, minWidth: 0 },
  detailPanel:    { width: 'min(360px, 100%)', flexShrink: 0, background: 'var(--mcc-surface, #fff)', border: '1px solid var(--mcc-border, #e2e8f0)', borderRadius: 'var(--mcc-radius, 16px)', boxShadow: '0 2px 12px rgba(0,0,0,0.07)', position: 'sticky', top: '24px' },
  pageHeader:     { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '20px' },
  title:          { fontSize: '24px', fontWeight: '700', color: 'var(--mcc-ink, #0f172a)', margin: 0 },
  subtitle:       { fontSize: '14px', color: 'var(--mcc-secondary, #52647a)', margin: '4px 0 0' },
  addBtn:         { background: 'linear-gradient(135deg, #005599, #13B5EA)', color: 'var(--mcc-surface, #fff)', border: 'none', borderRadius: '8px', padding: '10px 20px', fontSize: '14px', fontWeight: '600', cursor: 'pointer' },
  formCard:       { background: 'var(--mcc-surface, #fff)', border: '1px solid var(--mcc-border, #e2e8f0)', borderRadius: 'var(--mcc-radius, 16px)', padding: '24px', marginBottom: '20px', boxShadow: '0 2px 8px rgba(0,0,0,0.06)' },
  formTitle:      { fontSize: '15px', fontWeight: '700', color: 'var(--mcc-ink, #0f172a)', margin: '0 0 16px' },
  form:           { display: 'flex', flexDirection: 'column', gap: '14px' },
  formRow:        { display: 'flex', gap: '14px', flexWrap: 'wrap' },
  field:          { display: 'flex', flexDirection: 'column', gap: '5px', flex: 1, minWidth: '140px' },
  label:          { fontSize: '12px', fontWeight: '600', color: '#374151' },
  input:          { padding: '9px 12px', fontSize: '14px', border: '1.5px solid #d1d5db', borderRadius: '8px', outline: 'none', width: '100%', boxSizing: 'border-box' },
  select:         { padding: '9px 12px', fontSize: '14px', border: '1.5px solid #d1d5db', borderRadius: '8px', outline: 'none', background: 'var(--mcc-surface, #fff)' },
  fileInput:      { fontSize: '13px', color: '#475569' },
  fileName:       { fontSize: '12px', color: '#0066b3', fontWeight: '500' },
  formActions:    { display: 'flex', gap: '10px', justifyContent: 'flex-end' },
  cancelBtn:      { background: '#f1f5f9', color: '#475569', border: 'none', borderRadius: '8px', padding: '9px 18px', fontSize: '13px', fontWeight: '600', cursor: 'pointer' },
  submitBtn:      { background: 'linear-gradient(135deg, #005599, #13B5EA)', color: 'var(--mcc-surface, #fff)', border: 'none', borderRadius: '8px', padding: '9px 22px', fontSize: '13px', fontWeight: '600', cursor: 'pointer' },
  filterBar:      { display: 'flex', gap: '10px', marginBottom: '16px', flexWrap: 'wrap' },
  filterInput:    { padding: '8px 12px', fontSize: '13px', border: '1.5px solid #e2e8f0', borderRadius: '8px', outline: 'none', flex: 1, minWidth: '140px' },
  filterSelect:   { padding: '8px 12px', fontSize: '13px', border: '1.5px solid #e2e8f0', borderRadius: '8px', outline: 'none', background: 'var(--mcc-surface, #fff)' },
  errorBox:       { background: '#fef2f2', border: '1px solid #fecaca', color: '#dc2626', borderRadius: '8px', padding: '10px 14px', fontSize: '13px', marginBottom: '14px' },
  centerCell:     { padding: '48px', textAlign: 'center', color: '#94a3b8', fontSize: '14px' },
  recordList:     { display: 'flex', flexDirection: 'column', gap: '10px' },
  recordCard:     { border: '1.5px solid #e2e8f0', borderRadius: 'var(--mcc-radius, 16px)', padding: '16px', transition: 'border-color 0.15s, background 0.15s' },
  recordTop:      { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' },
  fileIcon:       { fontSize: '22px' },
  recordMeta:     { display: 'flex', gap: '6px' },
  badge:          { padding: '3px 9px', borderRadius: '20px', fontSize: '11px', fontWeight: '600' },
  recordTitle:    { fontSize: '15px', fontWeight: '700', color: 'var(--mcc-ink, #0f172a)', marginBottom: '4px' },
  recordSub:      { fontSize: '12px', color: 'var(--mcc-secondary, #52647a)' },
  pendingActions: { display: 'flex', gap: '8px', marginTop: '10px', paddingTop: '10px', borderTop: '1px solid #f1f5f9' },
  approveBtn:     { background: '#f0fdf4', color: '#16a34a', border: 'none', borderRadius: '6px', padding: '5px 12px', fontSize: '12px', fontWeight: '600', cursor: 'pointer' },
  rejectBtn:      { background: '#fef2f2', color: '#dc2626', border: 'none', borderRadius: '6px', padding: '5px 12px', fontSize: '12px', fontWeight: '600', cursor: 'pointer' },
  pagination:     { display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '16px', marginTop: '20px' },
  pageBtn:        { background: 'var(--mcc-surface, #fff)', border: '1px solid var(--mcc-border, #e2e8f0)', borderRadius: '8px', padding: '7px 14px', fontSize: '13px', cursor: 'pointer' },
  pageInfo:       { fontSize: '13px', color: 'var(--mcc-secondary, #52647a)' },
  detailHeader:   { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', padding: '16px 20px 14px', borderBottom: '1px solid #f1f5f9' },
  detailTitle:    { fontSize: '15px', fontWeight: '700', color: 'var(--mcc-ink, #0f172a)', margin: 0, flex: 1, paddingRight: '10px', wordBreak: 'break-word' },
  closeBtn:       { background: 'none', border: 'none', fontSize: '18px', color: '#94a3b8', cursor: 'pointer', flexShrink: 0, padding: '0 4px' },
  detailBody:     { padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: '10px' },
  detailRow:      { display: 'flex', justifyContent: 'space-between', alignItems: 'center' },
  detailLabel:    { fontSize: '12px', color: '#94a3b8', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.05em' },
  detailValue:    { fontSize: '13px', color: 'var(--mcc-ink, #0f172a)', fontWeight: '500' },
  detailDesc:     { fontSize: '13px', color: '#475569', lineHeight: '1.5', background: '#f8fafc', borderRadius: '8px', padding: '10px' },
  downloadBtn:    { display: 'block', width: '100%', textAlign: 'center', background: 'linear-gradient(135deg, #005599, #13B5EA)', color: 'var(--mcc-surface, #fff)', border: 'none', borderRadius: '8px', padding: '12px', fontSize: '14px', fontWeight: '600', textDecoration: 'none', marginTop: '4px', cursor: 'pointer', fontFamily: 'inherit' },
  versionsSection:{ borderTop: '1px solid #f1f5f9', paddingTop: '12px', marginTop: '4px' },
  sectionTitle:   { fontSize: '12px', fontWeight: '700', color: 'var(--mcc-secondary, #52647a)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '8px' },
  versionRow:     { display: 'flex', alignItems: 'center', gap: '8px', padding: '6px 0', borderBottom: '1px solid #f8fafc' },
  versionNum:     { fontSize: '12px', fontWeight: '700', color: '#0066b3', minWidth: '24px' },
  versionMeta:    { fontSize: '12px', color: 'var(--mcc-secondary, #52647a)', flex: 1 },
  versionLink:    { fontSize: '12px', color: '#0066b3', textDecoration: 'none', fontWeight: '600', background: 'none', border: 'none', cursor: 'pointer', fontFamily: 'inherit', padding: 0 },
  detailActions:  { display: 'flex', gap: '8px', flexWrap: 'wrap', paddingTop: '4px' },
  editBtn:        { background: '#e8f4fd', color: '#0066b3', border: 'none', borderRadius: '6px', padding: '6px 14px', fontSize: '12px', fontWeight: '600', cursor: 'pointer' },
  deleteBtn:      { background: '#fef2f2', color: '#dc2626', border: 'none', borderRadius: '6px', padding: '6px 14px', fontSize: '12px', fontWeight: '600', cursor: 'pointer' },
  logRow:         { display: 'flex', justifyContent: 'space-between', padding: '5px 0', borderBottom: '1px solid #f8fafc' },
  logUser:        { fontSize: '12px', color: '#374151', fontWeight: '500' },
  logTime:        { fontSize: '11px', color: '#94a3b8' },
};
