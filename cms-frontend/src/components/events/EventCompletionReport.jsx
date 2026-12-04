import { useEffect, useRef, useState } from 'react';
import axiosInstance from '../../api/axiosInstance';
import { apiErrorMessage } from '../../utils/apiErrorMessage';
import { downloadReportCsv } from '../../utils/reportCsv';
import { CHURCH_REPORT_BANNER, CHURCH_REPORT_NAME } from '../../utils/reportBranding';
import ModalDialog from '../common/ModalDialog';

const label = (key) => key.replaceAll('_', ' ').replace(/^./, (first) => first.toUpperCase());

export function eventReportSections(report) {
  const rows = (entries) => Object.entries(entries).map(([key, value]) => [label(key), value]);
  const section = (title, columns, records) => ({ title, columns, records });
  return [
    section('Participation', ['Measure', 'Count'], rows(report.participation)),
    section('Attendance', ['Measure', 'Count'], report.attendance ? rows(report.attendance) : [['Attendance data unavailable', '']]),
    ...(report.seminar ? [
      section('Seminar attendance', ['Measure', 'Count'], [
        ['Unique newcomers', report.seminar.unique_attendees],
        ['Finalized unique newcomers', report.seminar.finalized_unique_attendees],
        ['Completed all five days', report.seminar.completed],
      ]),
      section('Seminar by day', ['Date', 'Status', 'Check-ins', 'Finalized check-ins'], report.seminar.days.map((row) => [row.date, row.status, row.attended, row.finalized_attended])),
    ] : report.unavailable_sections?.includes('seminar') ? [section('Seminar attendance', ['Status'], [['Seminar data unavailable']])] : []),
    section('Program', ['Segment', 'Start', 'End', 'Lead'], report.program.map((row) => [row.title, row.start_time, row.end_time, row.lead_person])),
    section('Committees', ['Committee', 'Chair'], report.committees.map((row) => [row.name, row.chair])),
    section('Assignments', ['Assignee', 'Duty', 'Committee', 'Status'], [
      ...(report.coordinator ? [[report.coordinator, 'Event coordinator', '', 'assigned']] : []),
      ...report.staff_assignments.map((row) => [row.label, row.duty, '', 'assigned']),
      ...report.assignments.map((row) => [row.member, row.role_title, row.committee, row.status]),
    ]),
    section('Resources', ['Item', 'Quantity', 'Status'], report.resources.map((row) => [row.item, row.quantity, row.status])),
    ...(report.finance ? [
      section('Finance · PHP', ['Measure', 'Amount'], rows(report.finance)),
      section('Posted expenses · PHP', ['Date', 'Amount'], report.expenses.map((row) => [row.date, Number(row.amount)])),
    ] : []),
    section('Completion checklist', ['Item', 'Status'], report.checklist.map((row) => [row.label, row.done ? 'Complete' : 'Pending'])),
  ];
}

export default function EventCompletionReport({ eventId, open, onClose }) {
  const printContent = useRef(null);
  const [report, setReport] = useState(null);
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  useEffect(() => {
    if (!open) return undefined;
    let active = true;
    setReport(null);
    setError('');
    setPending(true);
    axiosInstance.get(`/events/${eventId}/completion-report`).then((response) => {
      if (active) setReport(response.data.data);
    }).catch((err) => {
      if (active) setError(apiErrorMessage(err, 'The event report is unavailable. Reopen it to try again.'));
    }).finally(() => { if (active) setPending(false); });
    return () => { active = false; };
  }, [eventId, open]);

  const metadata = report ? [
    ['Event', report.event.title], ['Dates', [report.event.start_date, report.event.end_date].filter(Boolean).join(' to ')],
    ['Location', report.event.location || '—'], ['Status', report.event.status],
    ['Data as of (Manila)', new Intl.DateTimeFormat('en-PH', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Manila' }).format(new Date(report.generated_at))],
  ] : [];
  const sections = report ? eventReportSections(report) : [];

  const download = async (format) => {
    try { await downloadReportCsv(`event-${eventId}-completion.csv`, 'Event completion report', metadata, sections, format); }
    catch { setError('Could not generate this download. Please try again.'); }
  };

  const print = async () => {
    const frame = document.createElement('iframe');
    frame.title = 'Event report print';
    Object.assign(frame.style, { position: 'fixed', width: '0', height: '0', border: '0' });
    document.body.append(frame);
    const { contentDocument: doc, contentWindow } = frame;
    if (!doc || !contentWindow) { frame.remove(); setError('Print preview is unavailable.'); return; }
    doc.title = `${report.event.title} · Event report`;
    const css = doc.createElement('style');
    css.textContent = 'body{font:12px system-ui;color:#0f172a;margin:22px} h1,h2,h3{color:#003d70} table{width:100%;border-collapse:collapse} th,td{border:1px solid #cbd5e1;padding:5px;text-align:left} th{background:#e8f4fd} h3{break-after:avoid} tr{break-inside:avoid}';
    doc.head.append(css);
    doc.body.append(doc.importNode(printContent.current, true));
    await Promise.allSettled(Array.from(doc.images, (image) => image.decode()));
    contentWindow.addEventListener('afterprint', () => frame.remove(), { once: true });
    contentWindow.focus();
    contentWindow.print();
  };

  return (
    <ModalDialog open={open} onClose={onClose} title="Event report preview" maxWidth={850}
      footer={report && <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        <button type="button" className="mcc-btn-secondary" onClick={() => download('csv')}>Download CSV</button>
        <button type="button" className="mcc-btn-secondary" onClick={() => download('xlsx')}>Download Excel</button>
        <button type="button" className="mcc-btn-primary" onClick={print}>Print</button>
      </div>}>
      {pending && <p role="status">Loading report…</p>}
      {error && <p role="alert">{error}</p>}
      {report && <article ref={printContent} style={{ overflowWrap: 'anywhere' }}>
        <img src={CHURCH_REPORT_BANNER} alt={CHURCH_REPORT_NAME} style={{ display: 'block', width: 230, maxWidth: '100%', height: 'auto', background: '#fff' }} />
        <h2 style={{ marginBlock: '14px 8px' }}>{report.event.title}</h2>
        <dl>{metadata.slice(1).map(([name, value]) => <div key={name}><dt style={{ display: 'inline', fontWeight: 700 }}>{name} </dt><dd style={{ display: 'inline', margin: 0 }}>{value}</dd></div>)}</dl>
        {sections.map(({ title, columns, records }) => <section key={title}>
          <h3>{title}</h3>
          {records.length ? <div className="mcc-table-scroll"><table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'start' }}>
            <thead><tr>{columns.map((column) => <th key={column} scope="col">{column}</th>)}</tr></thead>
            <tbody>{records.map((row, index) => <tr key={index}>{columns.map((column, cell) => <td key={column}>{row[cell] ?? '—'}</td>)}</tr>)}</tbody>
          </table></div> : <p>No records.</p>}
        </section>)}
      </article>}
    </ModalDialog>
  );
}
