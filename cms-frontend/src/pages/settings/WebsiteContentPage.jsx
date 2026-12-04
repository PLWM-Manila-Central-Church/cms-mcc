import { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import axios from '../../api/axiosInstance';
import { apiErrorMessage } from '../../utils/apiErrorMessage';
import ModalDialog from '../../components/common/ModalDialog';
import { PlaylistEmbed, VideoEmbed } from '../public/PublicLayout';
import { websiteContentQuery } from '../public/websiteContent';
import { useConfirmation } from '../../context/ConfirmationContext';
import CompactPagination from '../../components/common/CompactPagination';

const collectionFields = {
  directory: [['name', 'Name'], ['address', 'Address'], ['phone', 'Public phone'], ['url', 'Website (HTTPS)']],
  topics: [['title', 'Title'], ['verse', 'Verse'], ['body', 'Description']],
  videos: [['title', 'Title'], ['id', 'YouTube video ID'], ['verse', 'Verse']],
  gatherings: [['title', 'Title'], ['lang', 'Service label'], ['time', 'Schedule'], ['pastor', 'Speaker'], ['loc', 'Location']],
  beliefs: [['title', 'Title'], ['image', 'Illustration'], ['body', 'Text (one point per line)']],
};
const beliefAssets = [
  ['/bible.webp', 'Bible'], ['/god.webp', 'God'], ['/jesus.webp', 'Jesus Christ'], ['/hs.webp', 'Holy Spirit'],
  ['/humans.webp', 'Humans'], ['/salvation.webp', 'Salvation'], ['/church.webp', 'Church'], ['/mk.png', 'Kingdom'],
];
const collectionPageSize = 8;
const labels = {
  home: 'Home', 'bible-seminar': 'Bible Seminar', 'bible-seminar-adults': 'Seminar for adults',
  sermons: 'Sermons', 'latest-sermon': 'Latest Sermon', 'sunday-sermon': 'Sunday Sermon',
  'christian-life': 'Christian Life', 'world-mission': 'World Mission', 'branch-directory': 'Church directory',
  introduction: 'Introduction', beliefs: 'What We Believe', 'church-identity': 'Church identity',
};
const fieldStyle = { display: 'grid', gap: 5, minWidth: 0 };
const inputStyle = { width: '100%', padding: '9px 11px', border: '1px solid var(--mcc-border)', borderRadius: 8, font: 'inherit' };

function ContentPreview({ kind, value }) {
  if (kind === 'video' && /^[\w-]{11}$/.test(value)) return <VideoEmbed videoId={value} title="Draft video" />;
  if (kind === 'playlist' && /^[\w-]{12,100}$/.test(value)) return <PlaylistEmbed playlistId={value} title="Draft playlist" />;
  if (!Array.isArray(value)) return <p style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{value}</p>;
  if (!value.length) return <p>No items to publish.</p>;
  return <ol style={{ paddingLeft: 22 }}>
    {value.map((entry, index) => <li key={index} style={{ marginBottom: 10, overflowWrap: 'anywhere' }}>
      <strong>{entry.title || entry.name}</strong>
      {[entry.verse, entry.body, entry.address, entry.phone, entry.url, entry.lang, entry.time, entry.pastor, entry.loc, entry.id]
        .filter(Boolean).map((part, i) => <div key={i} style={{ whiteSpace: 'pre-line' }}>{part}</div>)}
    </li>)}
  </ol>;
}

export default function WebsiteContentPage() {
  const [sections, setSections] = useState([]);
  const [key, setKey] = useState('');
  const [value, setValue] = useState('');
  const [preview, setPreview] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [collectionPage, setCollectionPage] = useState(1);
  const [search, setSearch] = useState('');
  const { confirm } = useConfirmation();
  const queryClient = useQueryClient();
  const section = sections.find((item) => item.key === key);
  const fields = collectionFields[section?.kind];
  const dirty = section && JSON.stringify(value) !== JSON.stringify(section.draft);
  const hasDraft = section && JSON.stringify(section.draft) !== JSON.stringify(section.published);
  const filtered = Array.isArray(value) ? value.map((entry, i) => ({ entry, i }))
    .filter(({ entry }) => String(entry.name || entry.title || '').toLowerCase().includes(search.trim().toLowerCase())) : [];
  const totalCollectionPages = Math.max(1, Math.ceil(filtered.length / collectionPageSize));
  const visiblePage = Math.min(collectionPage, totalCollectionPages);
  const changeField = (index, field, nextValue) => setValue(items => items.map((row, i) => i === index ? { ...row, [field]: nextValue } : row));

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await axios.get('/public/content/manage');
      const items = response.data.data;
      const current = items.find((item) => item.key === key) || items[0];
      setSections(items);
      setKey(current?.key || '');
      setValue(current?.draft ?? '');
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not load website content.'));
    } finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []); // initial workspace load

  const save = async (publish) => {
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const response = await axios.put(`/public/content/manage/${key}`, { value, revision: section.revision, publish });
      const updated = response.data.data;
      setSections(items => items.map(item => item.key === key ? { ...item, ...updated } : item));
      setValue(updated.draft);
      setPreview(false);
      if (publish) await queryClient.invalidateQueries({ queryKey: websiteContentQuery });
      setNotice(publish ? 'Published to the public website.' : 'Draft saved.');
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not save the section.'));
    } finally { setSaving(false); }
  };

  const move = (index, offset) => setValue(items => {
    const next = [...items];
    [next[index], next[index + offset]] = [next[index + offset], next[index]];
    return next;
  });

  return <div style={{ maxWidth: 880, margin: '0 auto' }}>
    <h1 className="workspace-page-title">Website Content</h1>
    <p style={{ color: 'var(--mcc-secondary)' }}>Edit the public pages, videos, and church directory.</p>
    {notice && <p role="status">{notice}</p>}
    {error && !preview && <p role="alert">{error}</p>}
    {loading && <p role="status">Loading website content…</p>}
    {!loading && !section && <button className="mcc-btn-secondary" onClick={load}>Retry</button>}
    {section && <section className="mcc-card" style={{ padding: 20 }}>
      <label style={fieldStyle}>Website section
        <select style={inputStyle} disabled={saving || loading} value={key} onChange={async event => {
          const selected = sections.find(item => item.key === event.target.value);
          if (dirty && !await confirm({ title: 'Discard unsaved changes?', message: 'The changes to this section have not been saved.', confirmLabel: 'Discard changes' })) return;
          setKey(selected.key); setValue(selected.draft); setNotice(''); setError('');
          setCollectionPage(1); setSearch('');
        }}>
          {Object.entries(labels).map(([page, label]) => <optgroup label={label} key={page}>
            {sections.filter(item => item.page === page).map(item => <option key={item.key} value={item.key}>{item.label}</option>)}
          </optgroup>)}
        </select>
      </label>
      <p>{dirty ? 'Unsaved changes' : hasDraft ? 'Unpublished draft' : 'Published'}</p>
      <div style={{ display: 'grid', gap: 12 }}>
        {fields ? <>
          <label style={fieldStyle}>Search this section
            <input type="search" style={inputStyle} value={search} onChange={event => { setSearch(event.target.value); setCollectionPage(1); }} />
          </label>
          {!filtered.length && <p>No items in this view.</p>}
          {filtered.slice((visiblePage - 1) * collectionPageSize, visiblePage * collectionPageSize).map(({ entry, i }) => <fieldset key={i} style={{ minWidth: 0, border: '1px solid var(--mcc-border)', borderRadius: 8 }}>
            <legend>{entry.name || entry.title || `Item ${i + 1}`}</legend>
            <div style={{ display: 'grid', gap: 9 }}>
              {fields.map(([field, label]) => <label key={field} style={fieldStyle}>{label}
                {field === 'body' ? <textarea rows={3} style={inputStyle} value={entry[field] || ''} onChange={event => changeField(i, field, event.target.value)} />
                  : field === 'image' ? <select style={inputStyle} value={entry[field] || beliefAssets[0][0]} onChange={event => changeField(i, field, event.target.value)}>
                      {beliefAssets.map(([key, name]) => <option key={key} value={key}>{name}</option>)}
                    </select>
                  : <input style={inputStyle} value={entry[field] || ''} onChange={event => changeField(i, field, event.target.value)} />}
              </label>)}
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 10 }}>
              <button className="mcc-btn-secondary" type="button" disabled={i === 0} onClick={() => move(i, -1)}>Move up</button>
              <button className="mcc-btn-secondary" type="button" disabled={i === value.length - 1} onClick={() => move(i, 1)}>Move down</button>
              <button className="mcc-btn-secondary" type="button" onClick={() => setValue(items => items.filter((_, j) => i !== j))}>Remove</button>
            </div>
          </fieldset>)}
          <CompactPagination page={visiblePage} total={filtered.length} totalPages={totalCollectionPages} limit={collectionPageSize} onPageChange={setCollectionPage} />
          <button className="mcc-btn-secondary" type="button" onClick={() => {
            const next = Object.fromEntries(fields.map(([field]) => [field, field === 'image' ? beliefAssets[0][0] : '']));
            setValue(items => [...items, next]); setSearch(''); setCollectionPage(Math.ceil((value.length + 1) / collectionPageSize));
          }}>Add item</button>
        </> : <label style={fieldStyle}>{section.label}
          <textarea rows={section.kind === 'copy' ? 5 : 2} maxLength={section.kind === 'copy' ? 4000 : 100}
            style={inputStyle} value={value} onChange={event => setValue(event.target.value)} />
        </label>}
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 18 }}>
        <button className="mcc-btn-secondary" type="button" disabled={saving || !dirty} onClick={() => save(false)}>Save draft</button>
        <button className="mcc-btn-primary" type="button" disabled={saving || (!dirty && !hasDraft)} onClick={() => setPreview(true)}>Review and publish</button>
        {error && <button className="mcc-btn-secondary" type="button" disabled={saving || loading} onClick={load}>Reload sections</button>}
      </div>
    </section>}
    <ModalDialog open={preview} title="Review website changes" onClose={() => !saving && setPreview(false)}
      footer={<>
        <button className="mcc-btn-secondary" type="button" disabled={saving} onClick={() => setPreview(false)}>Back</button>
        <button className="mcc-btn-primary" type="button" disabled={saving} onClick={() => save(true)}>{saving ? 'Publishing…' : 'Publish'}</button>
      </>}>
      {error && <p role="alert">{error}</p>}
      {section && <ContentPreview kind={section.kind} value={value} />}
    </ModalDialog>
  </div>;
}
