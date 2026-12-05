import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { mkdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { chromium } from 'playwright';

const base = new URL(process.env.QR_E2E_BASE_URL || 'http://127.0.0.1:3000');
assert.ok(['127.0.0.1', 'localhost'].includes(base.hostname), 'Use an isolated loopback QA app.');
assert.ok(process.env.QR_E2E_FIXTURE_PATH, 'Seed the local QR browser accounts first.');
const fixture = JSON.parse(await readFile(process.env.QR_E2E_FIXTURE_PATH, 'utf8'));
const artifactDir = process.env.MCC_REVISION_ARTIFACTS || path.resolve('../output/qa/revisions');
await mkdir(artifactDir, { recursive: true });
const browser = await chromium.launch({ headless: true });
const problems = [];
const today = (days) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Manila' }).format(new Date(Date.now() + days * 86400000));
const shortId = randomUUID().slice(0, 8);

async function openPage(credentials) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce', timezoneId: 'Asia/Manila' });
  const page = await context.newPage();
  page.setDefaultTimeout(12000);
  page.on('pageerror', error => problems.push(error.message));
  if (credentials) {
    await page.goto(new URL('/login', base).href, { waitUntil: 'domcontentloaded' });
    await page.locator('input[name=email]').fill(credentials.email);
    await page.locator('input[name=password]').fill(credentials.password);
    const login = page.waitForResponse(response => new URL(response.url()).pathname === '/api/auth/login');
    await page.getByRole('button', { name: /sign in/i }).click();
    assert.equal((await login).status(), 200, 'The isolated fixture login must succeed.');
    await page.waitForURL(url => ['/dashboard', '/portal'].includes(url.pathname));
  }
  return page;
}

async function call(page, method, endpoint, data) {
  const response = await page.request.fetch(new URL(`/api${endpoint}`, base).href, {
    method, data, headers: { Origin: base.origin },
  });
  assert.ok(response.ok(), `${method} ${endpoint} returned ${response.status()}: ${await response.text()}`);
  return (await response.json()).data;
}

async function go(page, pathname, heading) {
  await page.goto(new URL(pathname, base).href, { waitUntil: 'domcontentloaded' });
  if (heading) await page.getByRole('heading', { name: heading }).first().waitFor();
}

async function capture(page, name, width) {
  await page.setViewportSize({ width, height: width < 600 ? 844 : 900 });
  await page.evaluate(() => document.fonts.ready);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  assert.ok(overflow <= 3, `${name} has ${overflow}px of horizontal page overflow at ${width}px.`);
  await page.screenshot({ path: path.join(artifactDir, `${name}-${width}.png`), animations: 'disabled' });
}

try {
  const admin = await openPage(fixture.admin);
  const publicPage = await openPage();
  const member = await openPage(fixture.members.direct);
  const finance = await openPage(fixture.finance);
  const registration = await openPage(fixture.registration);
  const pastor = await openPage(fixture.pastor);

  await go(publicPage, '/', /welcome to our church/i);
  await capture(publicPage, 'public-home-before-content-change', 1440);
  await go(admin, '/website-content', /website content/i);
  const editor = admin.getByLabel('Website section');
  await editor.selectOption('home.hero-welcome');
  const welcome = admin.getByRole('textbox', { name: 'Desktop welcome heading', exact: true });
  const original = await welcome.inputValue();
  await welcome.fill('Welcome to the QA');
  await admin.getByRole('button', { name: 'Save draft' }).click();
  await admin.getByText('Draft saved.', { exact: true }).waitFor();
  await go(publicPage, '/', /welcome to our church/i);
  await admin.getByRole('button', { name: 'Review and publish' }).click();
  const preview = admin.getByRole('dialog', { name: /review website changes/i });
  await preview.getByRole('button', { name: 'Publish', exact: true }).click();
  await admin.getByText('Published to the public website.', { exact: true }).waitFor();
  await go(publicPage, '/', /welcome to the qa church/i);
  await capture(publicPage, 'public-home-published-content', 1440);
  await welcome.fill(original);
  await admin.getByRole('button', { name: 'Review and publish' }).click();
  await preview.getByRole('button', { name: 'Publish', exact: true }).click();
  await admin.getByText('Published to the public website.', { exact: true }).waitFor();
  await editor.selectOption('branch-directory.churches');
  await admin.getByRole('searchbox', { name: 'Search this section' }).fill('Manila');
  await capture(admin, 'website-directory-editor', 1280);
  await go(publicPage, '/world-mission/status', /status of world mission/i);
  await capture(publicPage, 'public-branch-directory', 390);
  console.log('PASS website draft, publication, and responsive directory');

  await go(admin, '/events', /^events$/i);
  await admin.getByRole('button', { name: /new event/i }).click();
  const eventForm = admin.getByRole('dialog', { name: 'Create New Event' });
  const title = `Revision browser event ${shortId}`;
  const description = `Bring your Bible and meet in the main hall. Reference ${shortId}.`;
  await eventForm.getByLabel(/^title/i).fill(title);
  await eventForm.getByLabel(/^description/i).fill(description);
  await eventForm.getByLabel(/^start date/i).fill(today(1));
  await eventForm.getByLabel(/^end date/i).fill(today(2));
  await eventForm.getByLabel(/^start time/i).fill('09:00');
  await eventForm.getByLabel(/^end time/i).fill('11:00');
  const saveDraft = eventForm.getByRole('button', { name: 'Save private draft' });
  for (const width of [390, 768]) {
    await capture(admin, 'event-form', width);
    const dialogBounds = await eventForm.boundingBox();
    const submitBounds = await saveDraft.boundingBox();
    assert.ok(dialogBounds && submitBounds && submitBounds.y + submitBounds.height <= dialogBounds.y + dialogBounds.height);
  }
  await saveDraft.click();
  await eventForm.waitFor({ state: 'hidden' });
  const events = await call(admin, 'GET', `/events?search=${encodeURIComponent(title)}`);
  const event = events.events.find(row => row.title === title);
  assert.equal(event.lifecycle_status, 'draft');
  assert.ok(!(await call(member, 'GET', '/member-portal/events')).some(row => row.id === event.id));
  const row = admin.getByRole('row').filter({ hasText: title });
  await row.getByRole('button', { name: /publish/i }).click();
  const confirmation = admin.getByRole('alertdialog');
  const published = admin.waitForResponse(response => response.request().method() === 'POST'
    && new URL(response.url()).pathname === '/api/events/' + event.id + '/publish');
  await confirmation.getByRole('button', { name: /publish/i }).click();
  const response = await published;
  assert.equal(response.status(), 200);
  assert.equal((await response.json()).data.lifecycle_status, 'published');
  assert.ok((await call(member, 'GET', '/member-portal/events')).some(row => row.id === event.id));
  await go(publicPage, '/');
  const eventDetails = publicPage.locator(`summary[aria-label="Event details for ${title}"]`);
  await eventDetails.press('Enter');
  await publicPage.getByText(description, { exact: true }).waitFor();
  console.log('PASS event draft, visibility, and publishing');

  await call(admin, 'POST', `/events/${event.id}/budgets`, { title: 'Equipment QA', total_requested: 450, submit_immediately: true });
  await go(finance, '/finance/approvals', /expense approval workflow/i);
  const queue = finance.locator('#event-finance');
  const budgetRow = queue.getByRole('listitem').filter({ hasText: title });
  await budgetRow.getByRole('button', { name: 'Approve budget' }).click();
  const review = finance.getByRole('dialog', { name: 'Approve budget' });
  await review.getByLabel('Approved amount').fill('400');
  await review.getByRole('button', { name: 'Confirm' }).click();
  await queue.getByText('Event budget approved.', { exact: true }).waitFor();
  await capture(finance, 'finance-approval', 1280);

  const paymentMethods = await call(finance, 'GET', '/finance/payment-methods');
  assert.ok(paymentMethods.length, 'Seed a payment method in the isolated Finance fixture.');
  const category = await call(admin, 'POST', '/finance/expense-categories', { category_name: `Revision QA equipment ${shortId}` });
  const advance = await call(admin, 'POST', `/events/${event.id}/cash-advances`, { recipient_name: 'Revision QA buyer', amount_released: 200 });
  await go(finance, '/finance/approvals', /expense approval workflow/i);
  const advanceRow = queue.getByRole('listitem').filter({ hasText: title }).filter({ hasText: 'Cash advance' });
  await advanceRow.getByRole('button', { name: 'Release advance' }).click();
  await finance.getByRole('dialog', { name: 'Release advance' }).getByRole('button', { name: 'Confirm' }).click();
  await queue.getByText('Cash advance released.', { exact: true }).waitFor();
  await call(admin, 'POST', `/events/${event.id}/liquidations`, {
    cash_advance_id: advance.id, submit_immediately: true, items: [{ description: 'Equipment rental', amount: 140 }],
  });
  await go(finance, '/finance/approvals', /expense approval workflow/i);
  const liquidationRow = queue.getByRole('listitem').filter({ hasText: title }).filter({ hasText: 'Liquidation' });
  await liquidationRow.getByRole('button', { name: 'Verify and post expenses' }).click();
  const posting = finance.getByRole('dialog', { name: 'Verify and post expenses' });
  await posting.getByRole('combobox', { name: /expense category for uncategorized items/i }).selectOption(String(category.id));
  await posting.getByRole('combobox', { name: /payment method/i }).selectOption(String(paymentMethods[0].id));
  await capture(finance, 'finance-liquidation', 1280);
  await posting.getByRole('button', { name: 'Confirm' }).click();
  await queue.getByText('Liquidation posted to expenses.', { exact: true }).waitFor();

  await go(admin, `/events/${event.id}`, title);
  await admin.getByRole('button', { name: /event report/i }).click();
  const report = admin.getByRole('dialog', { name: 'Event report preview' });
  await report.getByText('Completion checklist').waitFor();
  await capture(admin, 'event-report-preview', 1440);
  for (const [label, ext] of [['Download CSV', 'csv'], ['Download Excel', 'xlsx']]) {
    const downloaded = admin.waitForEvent('download');
    await report.getByRole('button', { name: label }).click();
    const download = await downloaded;
    const destination = path.join(artifactDir, `event-report.${ext}`);
    await download.saveAs(destination);
    const bytes = await readFile(destination);
    if (ext === 'csv') {
      assert.ok(bytes.includes(Buffer.from(title)));
      assert.match(bytes.toString(), /"Approved budget","400"/i);
      assert.match(bytes.toString(), /"Actual posted expenses","140"/i);
    } else {
      const { default: ExcelJS } = await import('exceljs');
      const workbook = new ExcelJS.Workbook();
      await workbook.xlsx.load(bytes);
      const rows = [];
      workbook.worksheets.forEach(sheet => sheet.eachRow(row => rows.push(row.values)));
      assert.ok(rows.some(values => values.includes(title)), 'The workbook contains the current event.');
      assert.ok(rows.some(values => /approved budget/i.test(String(values[1])) && Number(values[2]) === 400), 'The workbook contains the approved amount.');
      assert.ok(rows.some(values => /actual posted expenses/i.test(String(values[1])) && Number(values[2]) === 140), 'The workbook contains the posted amount.');
    }
  }
  const [printMarkup] = await Promise.all([
    admin.evaluate(() => new Promise((resolve, reject) => {
      const observer = new MutationObserver((records) => {
        const frame = records.flatMap(record => [...record.addedNodes]).find(node => node instanceof HTMLIFrameElement && node.title === 'Event report print');
        if (!frame?.contentDocument?.querySelector('article')) return;
        clearTimeout(timeout);
        observer.disconnect();
        resolve(frame.contentDocument.documentElement.outerHTML);
      });
      const timeout = setTimeout(() => { observer.disconnect(); reject(new Error('The report did not prepare a printable document.')); }, 10000);
      observer.observe(document.body, { childList: true });
    })),
    report.getByRole('button', { name: 'Print', exact: true }).click(),
  ]);
  assert.ok(printMarkup.includes(title) && printMarkup.includes('Approved budget'));
  const printPage = await admin.context().newPage();
  await printPage.route('**/system-revisions-print-preview', route => route.fulfill({
    contentType: 'text/html', body: `<!doctype html>${printMarkup}`,
  }));
  await printPage.goto(new URL('/system-revisions-print-preview', base).href);
  const pdf = await printPage.pdf({ path: path.join(artifactDir, 'event-report.pdf'), format: 'A4', printBackground: true });
  assert.equal(pdf.subarray(0, 5).toString(), '%PDF-');
  await printPage.close();
  await report.getByRole('button', { name: /close event report preview/i }).click();
  console.log('PASS independent Finance approval, matching event exports, and printable report');

  const item = await call(admin, 'POST', '/inventory/items', { name: `Revision QA mic ${shortId}`, quantity: 5 });
  await admin.getByRole('tab', { name: /resources \(/i }).click();
  await admin.getByRole('link', { name: 'Request equipment' }).click();
  await admin.waitForURL(url => url.pathname === '/inventory' && url.searchParams.get('eventId') === String(event.id));
  await admin.getByLabel('Item *', { exact: true }).selectOption(String(item.id));
  await admin.getByLabel('Quantity *', { exact: true }).fill('2');
  assert.equal(await admin.getByLabel('Event *', { exact: true }).inputValue(), String(event.id));
  await admin.getByRole('button', { name: 'Submit Request' }).click();
  const itemRow = admin.getByRole('row').filter({ hasText: item.name }).first();
  await itemRow.getByRole('button', { name: /reject/i }).click();
  const reject = admin.getByRole('dialog', { name: 'Reject inventory request' });
  await reject.getByLabel('Reason', { exact: true }).selectOption('other');
  assert.equal(await reject.getByRole('button', { name: 'Reject request' }).isDisabled(), true);
  await reject.getByLabel('Explanation').fill('This fixture needs a different cable.');
  await capture(admin, 'inventory-rejection', 390);
  await reject.getByRole('button', { name: 'Reject request' }).click();
  await itemRow.getByText('This fixture needs a different cable.', { exact: false }).waitFor();
  console.log('PASS event-linked request and Other rejection validation');

  const readingMonth = '2026-11';
  const readingAnchor = new Date(`${readingMonth}-25T10:00:00+08:00`);
  const readingUrl = `/member-portal/bible-reading?month=${readingMonth}`;
  const reading = await call(member, 'GET', readingUrl);
  const chosenReading = reading.days.find(({ date, placeholder }) => !placeholder && date <= reading.today && !reading.completed.includes(date));
  assert.ok(chosenReading, 'The reading fixture must have an available day.');
  await member.clock.setFixedTime(readingAnchor);
  await go(member, '/portal?tab=bible', /^bible$/i);
  const day = member.getByRole('gridcell', { name: chosenReading.date, exact: true });
  await day.press('Enter');
  const dayDialog = member.getByRole('dialog');
  await dayDialog.getByRole('button', { name: 'Mark as read' }).click();
  await dayDialog.getByRole('button', { name: /mark as unread/i }).waitFor();
  await dayDialog.getByRole('button', { name: 'Close day readings' }).click();
  const marked = member.getByRole('gridcell', { name: `${chosenReading.date}, completed`, exact: true });
  await marked.waitFor();
  const persisted = await call(member, 'GET', readingUrl);
  assert.equal(persisted.count, reading.count + 1);
  const readingSize = member.getByLabel('Text size');
  const readingCellSize = () => marked.evaluate((cell) => {
    const reference = cell.querySelector('.portal-bible-reference');
    return {
      font: parseFloat(getComputedStyle(reference).fontSize),
      height: cell.getBoundingClientRect().height,
      fits: cell.scrollHeight <= cell.clientHeight + 1 && cell.scrollWidth <= cell.clientWidth + 1,
    };
  });
  for (const width of [390, 681, 768, 1280, 1440]) {
    await member.setViewportSize({ width, height: 900 });
    await readingSize.selectOption('standard');
    const standard = await readingCellSize();
    await readingSize.selectOption('large');
    const large = await readingCellSize();
    assert.ok(large.font > standard.font, `Large reading references must grow at ${width}px.`);
    assert.ok(large.height > standard.height && large.fits, `Large reading cells must grow and fit at ${width}px.`);
  }
  await capture(member, 'member-bible-large', 390);
  await capture(member, 'member-bible', 768);
  const profile = await call(member, 'GET', '/member-portal/profile');
  const memberName = `${profile.first_name} ${profile.last_name}`;
  await registration.clock.setFixedTime(readingAnchor);
  await go(registration, '/bible-reading', /^bible reading$/i);
  await registration.getByRole('searchbox', { name: 'Search name' }).fill(memberName);
  await registration.getByRole('row').filter({ hasText: memberName }).getByText(`${persisted.count} / ${persisted.target}`, { exact: true }).waitFor();
  await capture(registration, 'reading-monitor', 1280);
  await pastor.clock.setFixedTime(readingAnchor);
  await go(pastor, '/bible-reading', /^bible reading$/i);
  await pastor.getByRole('button', { name: 'Annual reading and evidence' }).click();
  await pastor.getByRole('heading', { name: '2026 completion evidence' }).waitFor();
  assert.equal(await pastor.getByLabel('Plan file (JSON)').count(), 0);
  await call(member, 'PUT', `/member-portal/bible-reading/${chosenReading.date}`, { completed: false });
  await member.clock.setFixedTime(new Date());
  await go(member, '/portal?tab=events', /calendar/i);
  await capture(member, 'member-calendar', 390);
  console.log('PASS large mobile calendar, synced member reading and Registration monitor, and Pastor read view');

  assert.deepEqual(problems, [], 'Application page errors');
} finally {
  await browser.close();
}
