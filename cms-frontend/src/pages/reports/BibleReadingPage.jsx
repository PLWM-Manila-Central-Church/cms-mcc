import { downloadReportCsv } from '../../utils/reportCsv';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import axiosInstance from '../../api/axiosInstance';
import IconActionButton from '../../components/common/IconActionButton';
import { sanitizeScriptureRef } from '../../utils/inputConstraints';
import { useAuth } from '../../context/AuthContext';
import AnnualReadingTools from './AnnualReadingTools';

const currentMonth = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Manila' }).slice(0, 7);
const monthLabel = (month) => new Date(`${month}-01T00:00:00Z`).toLocaleDateString('en-PH', {
  month: 'long', year: 'numeric', timeZone: 'UTC',
});
const dateLabel = (date) => new Date(`${date}T00:00:00Z`).toLocaleDateString('en-PH', {
  month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC',
});
const sortProgressRows = (members, sortBy) => [...members].sort((left, right) =>
  (sortBy === 'name' ? 0 : right.completed - left.completed) || left.name.localeCompare(right.name));

const S = {
  page: { maxWidth: 1100, margin: '0 auto', color: 'var(--mcc-ink, #0f172a)' },
  header: { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: 16, flexWrap: 'wrap', paddingBottom: 14, borderBottom: '1px solid var(--mcc-border, #e2e8f0)' },
  title: { margin: 0, fontSize: 26, fontWeight: 650, letterSpacing: '-.02em', color: '#003d70' },
  sub: { margin: '4px 0 0', fontSize: 13, color: 'var(--mcc-secondary, #52647a)' },
  controls: { display: 'flex', gap: 8, alignItems: 'center' },
  button: { minHeight: 38, padding: '8px 12px', border: '1px solid #c9dceb', borderRadius: 8, background: '#fff', color: '#005599', fontWeight: 650, fontSize: 13, cursor: 'pointer' },
  primary: { minHeight: 38, padding: '8px 14px', border: '1px solid #005599', borderRadius: 8, background: '#005599', color: '#fff', fontWeight: 650, fontSize: 13, cursor: 'pointer' },
  panel: { marginTop: 18, border: '1px solid var(--mcc-border, #e2e8f0)', borderRadius: 12, background: '#fff', padding: 16 },
  panelTitle: { margin: '0 0 10px', fontSize: 17, fontWeight: 650 },
  table: { width: '100%', borderCollapse: 'collapse', fontSize: 13 },
  th: { textAlign: 'left', padding: '8px 10px', color: 'var(--mcc-secondary, #52647a)', fontWeight: 650, borderBottom: '1px solid var(--mcc-border, #e2e8f0)', fontSize: 11, textTransform: 'uppercase', letterSpacing: '.04em' },
  td: { padding: '9px 10px', borderBottom: '1px solid #f1f5f9' },
  badge: { display: 'inline-block', padding: '2px 8px', borderRadius: 99, fontSize: 11, fontWeight: 700 },
  field: { display: 'grid', gap: 4, fontSize: 12, color: 'var(--mcc-secondary, #52647a)', fontWeight: 600 },
  input: { minHeight: 38, padding: '7px 10px', border: '1px solid #cbd5e1', borderRadius: 7, font: 'inherit', fontSize: 13, color: 'var(--mcc-ink, #0f172a)', background: '#fff' },
  row: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 10, alignItems: 'end' },
  empty: { margin: 0, padding: '10px 0', color: 'var(--mcc-secondary, #52647a)', fontSize: 13 },
  error: { margin: '12px 0 0', padding: '10px 12px', borderRadius: 8, background: '#fef2f2', color: '#b91c1c', border: '1px solid #fecaca', fontSize: 13 },
};

export default function BibleReadingPage() {
  const authState = useAuth();
  const canManageVerses = !authState || authState.user?.roleName === 'Registration Team';
  const [month, setMonth] = useState(currentMonth);
  const [monthlyProgress, setMonthlyProgress] = useState(null);
  const [monthlyVerses, setMonthlyVerses] = useState(null);
  const [verseRevision, setVerseRevision] = useState(0);
  const [groups, setGroups] = useState([]);
  const [cellGroups, setCellGroups] = useState([]);
  const [search, setSearch] = useState('');
  const [groupId, setGroupId] = useState('');
  const [cellGroupId, setCellGroupId] = useState('');
  const [sortBy, setSortBy] = useState('active');
  const [showAll, setShowAll] = useState(false);
  const [error, setError] = useState('');
  const [filterError, setFilterError] = useState('');
  const summaryRequest = useRef(0);
  const verseRequest = useRef(0);
  const [saving, setSaving] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [form, setForm] = useState({ group_id: '', sunday_date: '', reference: '', verse_text: '' });
  const monthProgress = monthlyProgress?.month === month ? monthlyProgress : null;
  const monthVerses = monthlyVerses?.month === month ? monthlyVerses : null;
  const summary = monthProgress?.data;
  const verses = monthVerses?.data;
  const updatedAt = monthProgress?.updatedAt;
  const progressParams = useMemo(() => ({
    month,
    ...(search.trim() ? { search: search.trim() } : {}),
    ...(groupId ? { group_id: groupId } : {}),
    ...(cellGroupId ? { cell_group_id: cellGroupId } : {}),
  }), [month, search, groupId, cellGroupId]);

  const load = useCallback(async () => {
    const requestId = ++summaryRequest.current;
    setRefreshing(true);
    try {
      const summaryResponse = await axiosInstance.get('/bible-reading/summary', { params: progressParams });
      if (requestId === summaryRequest.current) {
        setMonthlyProgress({ month, data: summaryResponse.data.data, updatedAt: new Date() });
      }
    } catch (requestError) {
      if (requestId === summaryRequest.current) {
        setMonthlyProgress((previous) => ({
          ...(previous?.month === month ? previous : {}),
          month,
          error: requestError.response?.data?.message || 'Member progress could not be loaded.',
        }));
      }
    } finally {
      if (requestId === summaryRequest.current) setRefreshing(false);
    }
  }, [month, progressParams]);

  useEffect(() => {
    load();
    return () => { summaryRequest.current++; };
  }, [load]);

  useEffect(() => {
    const refreshWhenVisible = () => {
      if (document.visibilityState === 'visible') load();
    };
    const timer = window.setInterval(refreshWhenVisible, 30000);
    window.addEventListener('focus', refreshWhenVisible);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', refreshWhenVisible);
    };
  }, [load]);

  const loadVerses = useCallback(async () => {
    const requestId = ++verseRequest.current;
    try {
      const response = await axiosInstance.get('/bible-reading/verses', { params: { month } });
      if (requestId === verseRequest.current) setMonthlyVerses({ month, data: response.data.data });
    } catch (requestError) {
      if (requestId === verseRequest.current) {
        setMonthlyVerses({ month, error: requestError.response?.data?.message || 'Memory verses could not be loaded.' });
      }
    }
  }, [month]);

  const loadFilters = useCallback(async () => {
    try {
      const [groupsResponse, cellGroupsResponse] = await Promise.all([
        axiosInstance.get('/members/dropdowns/groups'),
        axiosInstance.get('/members/dropdowns/cell-groups'),
      ]);
      setGroups(groupsResponse.data.data || []);
      setCellGroups(cellGroupsResponse.data.data || []);
      setFilterError('');
    } catch (requestError) {
      setFilterError(requestError.response?.data?.message || 'The reading monitor filters could not be loaded.');
    }
  }, []);

  useEffect(() => {
    loadVerses();
    return () => { verseRequest.current++; };
  }, [loadVerses, verseRevision]);
  useEffect(() => { loadFilters(); }, [loadFilters]);

  const progressRows = useMemo(() => sortProgressRows(summary?.members || [], sortBy), [summary, sortBy]);
  const visibleProgressRows = showAll ? progressRows : progressRows.slice(0, 10);
  const filteredFinished = progressRows.filter((member) => member.finished).length;

  const updateFilter = (setter) => (event) => {
    setter(event.target.value);
    setShowAll(false);
  };

  const exportReport = async (format) => {
    setExporting(true);
    setError('');
    try {
      const [progress, memory] = await Promise.all([
        axiosInstance.get('/bible-reading/summary', { params: progressParams }),
        axiosInstance.get('/bible-reading/verses', { params: { month } }),
      ]);
      const report = progress.data.data;
      if (report.members.length !== (report.filtered_total ?? report.total)) {
        throw new Error('The report did not return all member progress records for this view.');
      }
      const rows = sortProgressRows(report.members, sortBy);
      const metadata = [['Report period', monthLabel(month)]];
      if (progressParams.search) metadata.push(['Search name', progressParams.search]);
      if (groupId) metadata.push(['Group', groups.find((group) => String(group.id) === groupId)?.name ?? groupId]);
      if (cellGroupId) metadata.push(['Cell group', cellGroups.find((group) => String(group.id) === cellGroupId)?.name ?? cellGroupId]);
      metadata.push(['Order', sortBy === 'name' ? 'Name A–Z' : 'Most active']);
      await downloadReportCsv(`plwm-mcc-bible-reading-${month}.csv`, 'Bible Reading', metadata, [
        { title: 'Summary', columns: ['Metric', 'Count'], records: [
          ['Members', rows.length], ['Finished', rows.filter((member) => member.finished).length], ['Target days', report.target],
        ] },
        { title: 'Member progress', columns: ['Member', 'Days completed', 'Status'],
          records: rows.map((member) => [member.name, member.completed, member.finished ? 'Finished' : 'In progress']) },
        { title: 'Sunday memory verses', columns: ['Sunday', 'Group', 'Reference', 'Verse'],
          records: memory.data.data.map((verse) => [verse.sunday_date, verse.group, verse.reference, verse.verse_text]) },
      ], format);
    } catch (failure) {
      setError(failure.response?.data?.message || failure.message || 'The report could not be exported.');
    } finally {
      setExporting(false);
    }
  };

  const saveVerse = async (event) => {
    if (!canManageVerses) return;
    event.preventDefault();
    setSaving(true); setError('');
    try {
      await axiosInstance.post('/bible-reading/verses', form);
      setForm({ group_id: '', sunday_date: '', reference: '', verse_text: '' });
      setVerseRevision((revision) => revision + 1);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'The memory verse could not be saved.');
    } finally { setSaving(false); }
  };

  const removeVerse = async (id) => {
    if (!canManageVerses) return;
    setError('');
    try {
      await axiosInstance.delete(`/bible-reading/verses/${id}`);
      setVerseRevision((revision) => revision + 1);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'The memory verse could not be removed.');
    }
  };

  return (
    <section className="mcc-module" style={S.page} aria-label="Bible reading monitor">
      <header style={S.header}>
        <div>
          <h1 style={S.title}>Bible Reading</h1>
          <p style={S.sub}>Monthly reading progress and the memory verse each group carries on Sunday.</p>
          {updatedAt && <p style={S.sub}>Updated {updatedAt.toLocaleTimeString('en-PH', { hour: 'numeric', minute: '2-digit' })} · refreshes every 30 seconds</p>}
        </div>
        <div style={{ ...S.controls, flexWrap: 'wrap' }}>
          <button type="button" style={S.button} onClick={() => {
            load();
            setVerseRevision((revision) => revision + 1);
            if (filterError) loadFilters();
          }} disabled={refreshing}>
            {refreshing ? 'Refreshing…' : 'Refresh'}
          </button>
          <button type="button" style={S.button} onClick={() => exportReport('xlsx')} disabled={!summary || !verses || exporting}>Download Excel</button>
          <button type="button" style={S.button} onClick={() => exportReport('csv')} disabled={!summary || !verses || exporting}>Download CSV</button>
          <button type="button" style={S.button} onClick={() => setMonth((value) => {
            const [year, monthNumber] = value.split('-').map(Number);
            const date = new Date(Date.UTC(year, monthNumber - 2, 1));
            return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`;
          })} aria-label="Previous month">‹</button>
          <strong style={{ minWidth: 130, textAlign: 'center', fontSize: 13 }}>{monthLabel(month)}</strong>
          <button type="button" style={S.button} onClick={() => setMonth((value) => {
            const [year, monthNumber] = value.split('-').map(Number);
            const date = new Date(Date.UTC(year, monthNumber, 1));
            return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`;
          })} aria-label="Next month">›</button>
        </div>
      </header>

      {error && <div role="alert" style={S.error}>{error}</div>}

      <section style={S.panel} aria-label="Member progress" aria-busy={refreshing}>
        <h2 style={S.panelTitle}>Member progress</h2>
        {monthProgress?.error && <p role="alert" style={S.error}>{monthProgress.error}</p>}
        {filterError && <p role="alert" style={S.error}>{filterError}</p>}
        {summary && (
          <p style={{ ...S.sub, marginBottom: 10 }}>
            {filteredFinished} of {progressRows.length} members finished in this view · target {summary.target} days
          </p>
        )}
        {!summary ? !monthProgress?.error && <p style={S.empty}>Loading member progress…</p> : summary.target === 0 ? (
          <p style={S.empty}>The reading plan for this month has not been published yet.</p>
        ) : (
          <>
          <div className="bible-monitor-filters" style={{ marginBottom: 12 }}>
            <label style={S.field}>Search name
              <input aria-label="Search name" type="search" placeholder="First or last name" style={S.input} value={search} onChange={updateFilter(setSearch)} />
            </label>
            <label style={S.field}>Group
              <select aria-label="Filter by group" style={S.input} value={groupId} onChange={updateFilter(setGroupId)}>
                <option value="">All groups</option>
                {groups.map((group) => <option key={group.id} value={group.id}>{group.name}</option>)}
              </select>
            </label>
            <label style={S.field}>Cell group
              <select aria-label="Filter by cell group" style={S.input} value={cellGroupId} onChange={updateFilter(setCellGroupId)}>
                <option value="">All cell groups</option>
                {cellGroups.map((group) => <option key={group.id} value={group.id}>{group.name}</option>)}
              </select>
            </label>
            <label style={S.field}>Order
              <select aria-label="Order members" style={S.input} value={sortBy} onChange={(event) => setSortBy(event.target.value)}>
                <option value="active">Most active</option>
                <option value="name">Name A–Z</option>
              </select>
            </label>
          </div>
          {progressRows.length === 0 ? <p style={S.empty}>No members match these filters.</p> : (
          <div style={{ overflowX: 'auto' }}><table style={S.table}>
            <thead>
              <tr>
                <th style={S.th}>Member</th>
                <th style={S.th}>Days done</th>
                <th style={S.th}>Progress</th>
                <th style={S.th}>Status</th>
              </tr>
            </thead>
            <tbody>
              {visibleProgressRows.map((member) => (
                <tr key={member.member_id}>
                  <td style={S.td}>{member.name}</td>
                  <td style={S.td}>{member.completed} / {member.target}</td>
                  <td style={S.td}>
                    <span style={{ display: 'inline-block', width: 120, height: 6, borderRadius: 99, background: '#f1f5f9', verticalAlign: 'middle', marginRight: 8 }}>
                      <span style={{ display: 'block', width: `${Math.min(100, member.percent)}%`, height: '100%', borderRadius: 99, background: '#005599' }} />
                    </span>
                    {member.percent}%
                  </td>
                  <td style={S.td}>
                    <span style={{ ...S.badge, background: member.finished ? '#dcfce7' : '#f1f5f9', color: member.finished ? '#166534' : '#52647a' }}>
                      {member.finished ? 'Finished' : 'In progress'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table></div>
          )}
          {progressRows.length > 10 && (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap', paddingTop: 12 }}>
              <span style={S.sub}>Showing {visibleProgressRows.length} of {summary.filtered_total ?? progressRows.length}</span>
              <button type="button" style={S.button} onClick={() => setShowAll((value) => !value)}>
                {showAll ? 'Show top 10' : 'Show all'}
              </button>
            </div>
          )}
          </>
        )}
      </section>

      <AnnualReadingTools year={month.slice(0, 4)} canManage={canManageVerses} styles={S} onPublish={(year) => {
        if (String(year) === month.slice(0, 4)) load(); else setMonth(`${year}-01`);
      }} />

      <section style={S.panel} aria-label="Memory verses">
        <h2 style={S.panelTitle}>Memory verses</h2>
        {monthVerses?.error && <p role="alert" style={S.error}>{monthVerses.error}</p>}
        {!verses ? !monthVerses?.error && <p style={S.empty}>Loading memory verses…</p> : verses.length === 0 ? (
          <p style={S.empty}>No verse assigned for this month yet.</p>
        ) : (
          <ul style={{ listStyle: 'none', margin: '0 0 14px', padding: 0 }}>
            {verses.map((verse) => (
              <li key={verse.id} style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) auto', gap: 10, padding: '8px 0', borderBottom: '1px solid #f1f5f9' }}>
                <span style={{ minWidth: 0 }}>
                  <strong style={{ fontSize: 13 }}>{verse.group || 'Group'}</strong>
                  <span style={{ fontSize: 12, color: '#52647a' }}> · {dateLabel(verse.sunday_date)} · {verse.reference}</span>
                  <span style={{ display: 'block', fontSize: 12, color: '#475569', marginTop: 2 }}>{verse.verse_text}</span>
                </span>
                {canManageVerses && <IconActionButton icon="archive" label="Remove" title="Remove memory verse" tone="danger" onClick={() => removeVerse(verse.id)} />}
              </li>
            ))}
          </ul>
        )}

        {canManageVerses && <form onSubmit={saveVerse} style={S.row}>
          <label style={S.field}>Group
            <select aria-label="Group" style={S.input} required value={form.group_id} onChange={(event) => setForm({ ...form, group_id: event.target.value })}>
              <option value="">Select group</option>
              {groups.map((group) => <option key={group.id} value={group.id}>{group.name}</option>)}
            </select>
          </label>
          <label style={S.field}>Sunday
            <input aria-label="Sunday" type="date" required style={S.input} value={form.sunday_date} onChange={(event) => setForm({ ...form, sunday_date: event.target.value })} />
          </label>
          <label style={S.field}>Reference
            <input aria-label="Reference" maxLength={80} required placeholder="Psalm 23:1-6" style={S.input} value={form.reference} onChange={(event) => setForm({ ...form, reference: sanitizeScriptureRef(event.target.value, 80) })} />
          </label>
          <label style={{ ...S.field, gridColumn: '1 / -1' }}>Verse text
            <textarea aria-label="Verse text" maxLength={1000} required rows={2} style={{ ...S.input, resize: 'vertical' }} value={form.verse_text} onChange={(event) => setForm({ ...form, verse_text: event.target.value })} />
          </label>
          <button type="submit" style={S.primary} disabled={saving}>{saving ? 'Saving…' : 'Assign verse'}</button>
        </form>}
      </section>
    </section>
  );
}
