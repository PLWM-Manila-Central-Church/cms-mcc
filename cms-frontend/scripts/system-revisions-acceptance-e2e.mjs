import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { mkdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { chromium } from 'playwright';

const base = new URL(process.env.QR_E2E_BASE_URL || 'http://127.0.0.1:3000');
const publicBuild = new URL(process.env.MCC_ACCEPTANCE_PUBLIC_URL || 'http://127.0.0.1:3330');
for (const url of [base, publicBuild]) {
  assert.ok(['127.0.0.1', 'localhost'].includes(url.hostname), 'Use isolated loopback acceptance servers.');
}
const fixture = JSON.parse(await readFile(process.env.QR_E2E_FIXTURE_PATH, 'utf8'));
const output = process.env.MCC_REVISION_ARTIFACTS || path.resolve('../output/qa/revisions/final-acceptance');
const mailbox = process.env.MCC_ACCEPTANCE_MAILBOX;
const suffix = randomUUID().slice(0, 8);
const date = (offset) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Manila' }).format(new Date(Date.now() + offset * 86400000));
const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+VvU0AAAAASUVORK5CYII=', 'base64');
const pages = new Map();
const errors = [];
await mkdir(output, { recursive: true });
const browser = await chromium.launch();

async function go(page, route, origin = base) {
  await page.goto(new URL(route, origin).href, { waitUntil: 'domcontentloaded' });
}

async function open(label, credentials) {
  if (pages.has(label)) return pages.get(label);
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, timezoneId: 'Asia/Manila', reducedMotion: 'reduce' });
  page.setDefaultTimeout(12000);
  page.on('pageerror', error => errors.push(label + ': ' + error.message));
  pages.set(label, page);
  if (credentials) await signIn(page, credentials);
  return page;
}

async function signIn(page, credentials) {
  await go(page, '/login');
  await page.locator('input[name=email]').fill(credentials.email);
  await page.locator('input[name=password]').fill(credentials.password);
  const loggedIn = page.waitForResponse(response => new URL(response.url()).pathname === '/api/auth/login');
  await page.getByRole('button', { name: /sign in/i }).click();
  assert.equal((await loggedIn).status(), 200, 'The isolated account can sign in.');
  await page.waitForURL(url => ['/dashboard', '/portal'].includes(url.pathname));
}

async function request(page, endpoint, { method = 'GET', data, status } = {}) {
  const response = await page.request.fetch(new URL('/api' + endpoint, base).href, {
    method, data, headers: { Origin: base.origin },
  });
  const body = await response.json();
  const message = method + ' ' + endpoint + ' returned ' + response.status() + ': ' + (body.error?.message || body.message || '');
  if (status === undefined) assert.ok(response.ok(), message);
  else assert.equal(response.status(), status, message);
  return body.data;
}

async function capture(page, label, width, target) {
  await page.setViewportSize({ width, height: 900 });
  await page.evaluate(() => document.fonts.ready);
  if (target) await target.scrollIntoViewIfNeeded();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  assert.ok(overflow <= 3, label + ' overflows by ' + overflow + 'px at ' + width + 'px.');
  await page.screenshot({ path: path.join(output, label + '-' + width + '.png'), animations: 'disabled' });
}

async function chooseMember(section, field, name) {
  const input = section.getByRole('combobox', { name: field });
  await input.fill(name);
  const option = section.getByRole('listbox', { name: field + ' results' }).getByRole('option').filter({ hasText: name.split(' ').at(-1) });
  await option.waitFor();
  await input.press('Enter');
  await option.waitFor({ state: 'hidden' });
}

async function activation() {
  assert.ok(mailbox, 'Configure an isolated activation outbox for this case.');
  const admin = await open('admin', fixture.admin);
  const applicant = await open('activating member');
  const memberName = 'Acceptance Account ' + suffix;
  const email = 'mcc-activation-' + suffix + '@example.com';
  const password = 'QaMember-' + randomUUID();
  const group = await request(admin, '/cellgroups', { method: 'POST', data: { name: 'Acceptance Cell ' + suffix } });
  const member = await request(admin, '/members', { method: 'POST', data: { first_name: 'Acceptance', last_name: 'Account ' + suffix, email, cell_group_id: group.id, status: 'Active' } });
  assert.ok(member.id && group.id, 'Create the roster fixture and group.');

  const priorService = await request(admin, '/services', { method: 'POST', data: { title: 'Acceptance attended ' + suffix, service_date: date(-3), service_time: '10:00:00', status: 'published' } });
  const registration = await open('registration', fixture.registration);
  await go(registration, '/attendance');
  await registration.getByRole('button', { name: 'Record past attendance' }).click();
  const history = registration.getByRole('dialog', { name: 'Record past attendance' });
  await history.getByLabel('Occurrence date').fill(date(-3));
  await history.getByLabel('Service or event').selectOption('service-' + priorService.id + '-');
  await chooseMember(history, 'Search for attendee', memberName);
  await history.getByLabel('Reason for recording past attendance').fill('Verified QA attendance sheet.');
  await history.getByRole('button', { name: 'Record attendance' }).click();
  await registration.getByText('Past attendance recorded.', { exact: true }).waitFor();
  await capture(registration, 'past-attendance-saved', 768);
  await go(admin, '/users');
  await admin.getByRole('button', { name: 'Member activation', exact: true }).click();
  const invitations = admin.getByRole('dialog');
  await invitations.getByRole('button', { name: /bulk invitations/i }).click();
  await chooseMember(invitations, 'Find members to invite', memberName);
  await invitations.getByRole('button', { name: 'Preview invitations' }).click();
  await invitations.getByText(/ready to invite/i).waitFor();
  await invitations.getByRole('button', { name: 'Approve emails and send invitations' }).click();
  await invitations.getByText(/email sent/i).waitFor();
  const mail = (await readFile(mailbox, 'utf8')).trim().split('\n').map(line => JSON.parse(line)).findLast(message => message.to === email);
  assert.ok(mail, 'The isolated outbox contains the activation link.');
  const link = new URL(mail.activationUrl);
  assert.equal(link.origin, base.origin);
  await applicant.goto(link.href, { waitUntil: 'domcontentloaded' });
  await applicant.getByLabel('New password', { exact: true }).fill(password);
  await applicant.getByLabel('Confirm password', { exact: true }).fill(password);
  await applicant.getByRole('button', { name: 'Verify and continue' }).click();
  await applicant.getByText(/your member account is active/i).waitFor();
  await applicant.reload();
  await applicant.getByLabel('New password', { exact: true }).fill(password);
  await applicant.getByLabel('Confirm password', { exact: true }).fill(password);
  await applicant.getByRole('button', { name: 'Verify and continue' }).click();
  await applicant.getByRole('alert').filter({ hasText: /expired|already used/i }).waitFor();
  await signIn(applicant, { email, password });
  assert.equal((await request(applicant, '/member-portal/profile')).id, member.id);
  await go(applicant, '/portal?tab=attendance');
  assert.ok((await request(applicant, '/member-portal/attendance')).records.some(record => record.service_title === priorService.title));
  await applicant.getByRole('row').filter({ hasText: priorService.title }).getByText('Present', { exact: true }).waitFor();

  await go(admin, '/cell-groups');
  await admin.getByPlaceholder('Search by name or area…').fill(suffix);
  const groupRow = admin.getByRole('row').filter({ hasText: group.name }).first();
  await groupRow.getByRole('button', { name: 'Assign leader', exact: true }).click();
  const leadership = admin.getByRole('dialog', { name: 'Assign cell group leader' });
  await chooseMember(leadership, 'Find an active member to lead', memberName);
  await leadership.getByLabel('Reason for assignment').fill('Verified synthetic acceptance assignment.');
  await leadership.getByRole('button', { name: 'Assign leader', exact: true }).click();
  await leadership.waitFor({ state: 'hidden' });
  await groupRow.getByText(memberName, { exact: false }).waitFor();
  await capture(admin, 'assigned-existing-member', 1280);

  const promoted = await open('promoted member', { email, password });
  assert.equal(new URL(promoted.url()).pathname, '/dashboard');
  await promoted.getByRole('link', { name: 'Member Portal', exact: true }).click();
  await promoted.waitForURL(url => url.pathname === '/portal');
  assert.equal((await request(promoted, '/member-portal/profile')).id, member.id);
  await go(promoted, '/portal?tab=attendance');
  await promoted.getByRole('row').filter({ hasText: priorService.title }).getByText('Present', { exact: true }).waitFor();

  const newGroup = await request(admin, '/cellgroups', {
    method: 'POST', data: { name: 'Acceptance Transfer ' + suffix },
  });
  await go(admin, '/cell-groups');
  await admin.getByPlaceholder('Search by name or area…').fill(suffix);
  const destination = admin.getByRole('row').filter({ hasText: newGroup.name });
  await destination.getByRole('button', { name: 'Assign leader', exact: true }).click();
  await chooseMember(leadership, 'Find an active member to lead', memberName);
  await leadership.getByLabel('Reason for assignment').fill('Approved transfer for isolated QA.');
  const assign = leadership.getByRole('button', { name: 'Assign leader', exact: true });
  await assign.click();
  const transfer = leadership.getByRole('checkbox', { name: /move this member from leadership/i });
  await transfer.waitFor();
  assert.equal(await assign.isEnabled(), false);
  await transfer.check();
  await assign.click();
  await leadership.waitFor({ state: 'hidden' });
  await destination.getByText(memberName, { exact: true }).waitFor();
  await groupRow.getByText('Unassigned', { exact: true }).waitFor();
  const session = await request(promoted, '/auth/session');
  assert.equal(session.user.leaderAssignments.find(item => item.scopeType === 'cell_group')?.scopeId, newGroup.id);
  assert.equal((await request(promoted, '/member-portal/profile')).id, member.id);
  console.log('PASS past attendance, activation, single-use link, leadership transfer, and personal portal access');
}

async function enableQr(admin) {
  await go(admin, '/settings');
  const setting = admin.getByText('qr_attendance_enabled', { exact: true }).locator('xpath=../..');
  await admin.getByRole('button', { name: /services/i }).click();
  if (await setting.getByText('Enabled', { exact: true }).isVisible()) return;
  await setting.getByRole('button', { name: 'Toggle QR Attendance' }).click();
  await setting.getByText('Enabled', { exact: true }).waitFor();
}

async function seminar() {
  const admin = await open('admin', fixture.admin);
  const registration = await open('registration', fixture.registration);
  const pastor = await open('pastor', fixture.pastor);
  await enableQr(admin);
  const event = await request(admin, '/events', {
    method: 'POST', data: { title: 'Acceptance Seminar ' + suffix, start_date: date(-8), end_date: date(-4), start_time: '19:00', end_time: '21:00' },
  });
  const api = '/attendance/seminars/' + event.id;
  await request(admin, '/events/' + event.id + '/publish', { method: 'POST' });
  const route = '/attendance/qr?target_type=event&target_id=' + event.id;
  await go(registration, route);
  const panel = registration.getByRole('region', { name: 'Five-day Bible Seminar attendance' });
  await panel.getByRole('button', { name: 'Five-day seminar attendance' }).click();
  await panel.getByRole('button', { name: 'Create five seminar sessions' }).click();
  await panel.getByText('Five dated seminar sessions are ready.').waitFor();
  const session = await request(registration, api);
  assert.deepEqual(session.days.map(day => day.date), [-8, -7, -6, -5, -4].map(date));
  const newcomer = 'Acceptance Newcomer ' + suffix;
  const absent = 'Acceptance Absent ' + suffix;
  for (const person of [absent, newcomer]) {
    await panel.getByRole('textbox', { name: /newcomer.s full name/i }).fill(person);
    await panel.getByRole('button', { name: 'Add newcomer' }).click();
    await panel.getByRole('row').filter({ hasText: person }).waitFor();
  }
  const selected = await request(registration, api);
  const visitorId = selected.participants.find(row => row.full_name === newcomer).id;
  const dayControl = panel.getByRole('combobox', { name: /seminar day/i });
  for (const day of session.days) {
    await dayControl.selectOption(String(day.id));
    await panel.getByRole('textbox', { name: /reason for recording a past day/i }).fill('Verified isolated attendance sheet.');
    const saved = registration.waitForResponse(response => new URL(response.url()).pathname === '/api' + api + '/days/' + day.id + '/participants/' + visitorId);
    await panel.getByRole('button', { name: 'Check in newcomer' }).click();
    assert.equal((await saved).status(), 200);
  }
  await panel.getByText('1 unique attendees · 1 attended all five days', { exact: true }).waitFor();
  await panel.getByRole('textbox', { name: /reason for recording a past day/i }).fill('Verify repeat check-in protection.');
  await panel.getByRole('button', { name: 'Check in newcomer' }).click();
  await panel.getByText('Attendance was already recorded for this day.').waitFor();
  const dayFive = session.days.at(-1);
  await go(registration, route + '&session_id=' + dayFive.session_id);
  const dayFiveLabel = new Intl.DateTimeFormat('en-PH', { dateStyle: 'medium', timeZone: 'Asia/Manila' })
    .format(new Date(dayFive.date + 'T12:00:00+08:00'));
  const dayFiveOption = registration.getByRole('option', { name: new RegExp(dayFiveLabel + '.*Day 5') });
  await dayFiveOption.waitFor({ state: 'attached' });
  await registration.getByRole('textbox', { name: 'Reconciliation reason' }).fill('Attendance sheets reconciled for QA.');
  await registration.getByRole('button', { name: 'Finalize attendance' }).click();
  await registration.getByText('Attendance reconciliation finalized.').waitFor();
  await panel.getByRole('button', { name: 'Five-day seminar attendance' }).click();
  const missing = panel.getByRole('row').filter({ hasText: absent });
  const absences = missing.getByRole('cell', { name: 'Absent', exact: true });
  await absences.first().waitFor();
  assert.equal(await absences.count(), 1);
  const report = await request(admin, '/events/' + event.id + '/completion-report');
  assert.equal(report.seminar.completed, 1);
  assert.equal(report.seminar.finalized_unique_attendees, 1);
  await capture(registration, 'five-day-seminar', 1280, missing);
  await go(pastor, route);
  const view = pastor.getByRole('region', { name: 'Five-day Bible Seminar attendance' });
  await view.getByRole('button', { name: 'Five-day seminar attendance' }).click();
  await view.getByText(/1 attended all five days/).waitFor();
  assert.equal(await view.getByRole('button', { name: 'Check in newcomer' }).count(), 0);
  console.log('PASS five dated seminar check-ins, duplicate protection, finalized absence, and Pastor monitoring');
}

async function inventory() {
  const admin = await open('admin', fixture.admin);
  const event = await request(admin, '/events', { method: 'POST', data: { title: 'Acceptance Equipment Event ' + suffix, start_date: date(2) } });
  const item = await request(admin, '/inventory/items', { method: 'POST', data: { name: 'Acceptance Audio Kit ' + suffix, quantity: 5, item_type: 'reusable_asset' } });
  await go(admin, '/events/' + event.id);
  await admin.getByRole('tab', { name: /resources \(/i }).click();
  await admin.getByRole('link', { name: 'Request equipment' }).click();
  await admin.waitForURL(url => url.pathname === '/inventory' && url.searchParams.get('eventId') === String(event.id));
  await admin.getByLabel('Item *', { exact: true }).selectOption(String(item.id));
  await admin.getByLabel('Quantity *', { exact: true }).fill('3');
  assert.equal(await admin.getByLabel('Event *', { exact: true }).inputValue(), String(event.id));
  const created = admin.waitForResponse(response => new URL(response.url()).pathname === '/api/inventory/requests' && response.request().method() === 'POST');
  await admin.getByRole('button', { name: 'Submit Request', exact: true }).click();
  const creation = await created;
  assert.equal(creation.status(), 201);
  const { data: receipt } = await creation.json();
  assert.equal(receipt.event_id, event.id);

  const row = admin.getByRole('row').filter({ hasText: item.name }).first();
  await row.getByRole('button', { name: 'Approve and reserve' }).click();
  await row.getByText('Reserved', { exact: true }).waitFor();
  let stock = await request(admin, '/inventory/items/' + item.id);
  assert.deepEqual([Number(stock.quantity), Number(stock.reserved_quantity)], [5, 3]);
  await row.getByRole('button', { name: 'Check out' }).click();
  const out = admin.getByRole('dialog', { name: 'Check out reserved equipment' });
  await out.getByLabel('Borrower name').fill('Acceptance Equipment Borrower');
  await out.getByLabel('Return date').fill(date(5));
  await out.getByRole('button', { name: 'Confirm', exact: true }).click();
  await row.getByText('Issued', { exact: true }).waitFor();
  await go(admin, '/inventory');
  const ledger = admin.getByRole('region', { name: /inventory operations ledger/i });
  await ledger.getByRole('button', { name: /borrowing \(/i }).click();
  const loan = ledger.getByRole('row').filter({ hasText: item.name });
  await loan.getByText('3 (0 returned)', { exact: true }).waitFor();
  assert.equal(await loan.count(), 1);
  for (const [returned, condition, total] of [[1, 'Lost', 1], [1, 'Good', 2], [1, 'Damaged', 3]]) {
    await loan.getByRole('button', { name: 'Record Return' }).click();
    const returnedDialog = admin.getByRole('dialog', { name: 'Record equipment return' });
    await returnedDialog.getByLabel('Quantity').fill(String(returned));
    await returnedDialog.getByRole('combobox', { name: /condition/i }).selectOption({ label: condition });
    await returnedDialog.getByRole('button', { name: 'Confirm return' }).click();
    await loan.getByText('3 (' + total + ' returned)', { exact: true }).waitFor();
  }
  stock = await request(admin, '/inventory/items/' + item.id);
  assert.deepEqual([Number(stock.quantity), Number(stock.reserved_quantity), stock.status], [4, 0, 'Under Repair']);
  assert.equal(await loan.getByRole('button', { name: 'Record Return' }).count(), 0);
  const report = await request(admin, '/events/' + event.id + '/completion-report');
  assert.equal(report.resources.find(resource => resource.item === item.name).quantity, 3);
  await capture(admin, 'inventory-partial-and-final-return', 1280);
  console.log('PASS linked request, reservation, one loan, partial returns, lost and damaged items, and stock reconciliation');
}

async function evidence() {
  const registration = await open('registration', fixture.registration);
  const member = await open('member', fixture.members.direct);
  const pastor = await open('pastor', fixture.pastor);
  const memberName = [fixture.members.direct.firstName, fixture.members.direct.lastName].join(' ');
  let year;
  for (const candidate of [2025, 2024, 2023, 2022, 2021, 2020, 2019, 2018]) {
    const plan = await request(member, '/member-portal/bible-reading?month=' + candidate + '-02');
    if (!plan.year_target) { year = candidate; break; }
  }
  assert.ok(year, 'Use a disposable database with an unused synthetic reading year.');
  const month = year + '-02';
  const readingDay = month + '-01';
  const anchor = new Date(month + '-15T10:00:00+08:00');
  for (const page of [registration, member, pastor]) await page.clock.setFixedTime(anchor);
  await go(registration, '/bible-reading');
  const tools = registration.getByRole('region', { name: 'Annual Bible Reading' });
  await tools.getByRole('button', { name: 'Annual reading and evidence' }).click();
  const payload = { year, months: { [month]: { [readingDay]: { ot: 'Genesis 1' } } } };
  await tools.locator('input[type=file]').setInputFiles({ name: 'qa-reading-plan.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(payload)) });
  await tools.getByRole('button', { name: 'Preview plan' }).click();
  await tools.getByRole('button', { name: 'Publish ' + year + ' plan' }).click();
  await tools.getByText(year + ' plan published.', { exact: true }).waitFor();

  await go(member, '/portal?tab=bible');
  await member.getByRole('gridcell', { name: readingDay, exact: true }).press('Enter');
  const reading = member.getByRole('dialog');
  await reading.getByRole('button', { name: 'Mark as read', exact: true }).click();
  await reading.getByRole('button', { name: 'Mark as unread', exact: true }).waitFor();
  await reading.getByRole('button', { name: 'Close day readings' }).click();
  const upload = member.getByRole('region', { name: 'Annual reading evidence' });
  async function sendProof() {
    await upload.locator('input[type=file]').setInputFiles({ name: 'synthetic-reading-evidence.png', mimeType: 'image/png', buffer: png });
    const submitted = member.waitForResponse(response => new URL(response.url()).pathname === '/api/member-portal/bible-reading/proofs/' + year);
    await upload.getByRole('button', { name: 'Submit evidence' }).click();
    const response = await submitted;
    const result = await response.json();
    assert.ok(response.ok(), 'Evidence upload returned HTTP ' + response.status() + ': ' + (result.error?.message || result.message || ''));
    await upload.getByRole('status').filter({ hasText: /^Awaiting review$/ }).waitFor();
  }
  await sendProof();

  await go(registration, '/bible-reading');
  await tools.getByRole('button', { name: 'Annual reading and evidence' }).click();
  await tools.getByText(memberName, { exact: true }).waitFor();
  await tools.getByRole('button', { name: 'Return evidence', exact: true }).click();
  const returnDialog = registration.getByRole('dialog', { name: 'Return completion evidence' });
  await returnDialog.getByLabel('Reason for return').fill('Use a clearer synthetic confirmation.');
  await returnDialog.getByRole('button', { name: 'Confirm review' }).click();
  await tools.getByText('Evidence review saved.', { exact: true }).waitFor();
  await member.reload();
  await upload.getByText(/clearer synthetic confirmation/i).waitFor();
  await sendProof();
  await registration.reload();
  await tools.getByRole('button', { name: 'Annual reading and evidence' }).click();
  await tools.getByRole('button', { name: 'Approve', exact: true }).click();
  await registration.getByRole('dialog', { name: 'Approve completion evidence' }).getByRole('button', { name: 'Confirm review' }).click();
  await tools.getByText('Approved', { exact: true }).waitFor();

  await go(pastor, '/bible-reading');
  const pastorTools = pastor.getByRole('region', { name: 'Annual Bible Reading' });
  await pastorTools.getByRole('button', { name: 'Annual reading and evidence' }).click();
  await pastorTools.getByText(memberName, { exact: true }).waitFor();
  assert.equal(await pastorTools.getByRole('button', { name: /approve|return evidence/i }).count(), 0);
  const download = pastor.waitForEvent('download');
  await pastorTools.getByRole('button', { name: 'Download evidence' }).click();
  assert.deepEqual(await readFile(await (await download).path()), png);
  await member.reload();
  await upload.getByText('Approved', { exact: true }).waitFor();
  await capture(member, 'approved-reading-evidence', 390, upload);
  await member.clock.setFixedTime(new Date('2027-01-01T00:01:00+08:00'));
  await go(member, '/portal?tab=bible');
  await member.getByText(/reading plan for this month has not been published yet/i).waitFor();
  console.log('PASS reading plan publication, member proof, return and resubmission, Pastor download, and Manila year rollover');
}

async function publicRoutes() {
  const visitor = await open('visitor');
  const media = await request(visitor, '/public/media');
  assert.ok(media && typeof media === 'object');
  const paths = [
    '/', '/album', '/introduction', '/introduction/beliefs', '/introduction/ci',
    '/world-mission', '/world-mission/status', '/sermon', '/watch', '/sermon/latest',
    '/sermon/sunday', '/sermon/christian-life', '/bible-seminar', '/bible-seminar/adults',
  ];
  for (const [origin, prefix] of [[base, '/v2'], [publicBuild, '']]) {
    for (const route of paths) {
      const pathname = route === '/' ? prefix || '/' : prefix + route;
      await go(visitor, pathname, origin);
      await visitor.getByRole('main').first().waitFor();
      assert.equal(new URL(visitor.url()).pathname.replace(/\/$/, ''), pathname.replace(/\/$/, ''));
    }
    await go(visitor, prefix + '/watch', origin);
    await visitor.getByRole('heading', { name: 'Watch', exact: true }).waitFor();
    await capture(visitor, prefix ? 'v2-watch-in-cms' : 'standalone-watch', 390);
  }
  await go(visitor, '/login', publicBuild);
  await visitor.waitForURL(url => url.pathname === '/');
  assert.equal(await visitor.locator('input[name=password]').count(), 0);
  console.log('PASS current V2 routes, Watch at 390px, public media endpoint, and standalone build isolation');
}

const journeys = { activation, seminar, inventory, evidence, publicRoutes };
const requested = process.argv.slice(2);
assert.ok(requested.every(name => Object.hasOwn(journeys, name)), 'Unknown acceptance journey.');
const failed = [];
try {
  for (const name of requested.length ? requested : Object.keys(journeys)) {
    try { await journeys[name](); }
    catch (error) {
      failed.push(name);
      const step = error.stack?.match(/system-revisions-acceptance-e2e\.mjs:\d+:\d+/)?.[0];
      if (step) console.error('Failed step ' + step);
      console.error('FAIL ' + name + ': ' + error.message.replace(/token=[^ &#\n]+/gi, 'token=[redacted]'));
    }
  }
  assert.deepEqual(errors, [], 'Uncaught application errors.');
  assert.deepEqual(failed, [], 'Failed acceptance journeys.');
} finally {
  await browser.close();
}
