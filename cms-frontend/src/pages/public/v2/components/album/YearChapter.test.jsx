import { describe, test, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import userEvent from '@testing-library/user-event';
import YearChapter from './YearChapter';
import { YEARS, yearEntry } from '../../../../../data/archive';

const entry = (year) => yearEntry(year);
const renderChapter = (props) => render(
  <MemoryRouter initialEntries={['/v2/album']}>
    <YearChapter {...props} />
  </MemoryRouter>
);

describe('YearChapter', () => {
  test('names the year and shows one cover and the full photo count', () => {
    renderChapter({ entry: entry(2011), onOpen: () => {} });

    expect(screen.getByRole('heading', { level: 2, name: '2011' })).toBeInTheDocument();
    expect(screen.getAllByRole('img')).toHaveLength(1);
    expect(screen.getByText('19 photos')).toBeInTheDocument();
  });

  test('a single-photo year can still be opened', () => {
    renderChapter({ entry: entry(2003), onOpen: () => {} });

    expect(screen.getAllByRole('img')).toHaveLength(1);
    expect(screen.getByText('1 photo')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'View photos from 2003' })).toBeInTheDocument();
  });

  test('reserves dimensions from the manifest', () => {
    renderChapter({ entry: entry(2011), onOpen: () => {} });
    const [lead] = screen.getAllByRole('img');
    expect(lead).toHaveAttribute('width');
    expect(lead).toHaveAttribute('height');
    expect(lead).toHaveAttribute('loading', 'lazy');
  });

  test('passes the gallery trigger for focus return', async () => {
    const onOpen = vi.fn();
    renderChapter({ entry: entry(2026), onOpen: onOpen });

    const trigger = screen.getByRole('button', { name: 'View photos from 2026' });
    await userEvent.click(trigger);
    expect(onOpen).toHaveBeenCalledWith(trigger);
  });

  test('links to the active year and leaves the photo to the pinned stage', () => {
    renderChapter({ entry: entry(2016), pinned: true, active: true, onOpen: vi.fn() });
    const link = screen.getByRole('link', { name: '2016' });
    expect(link).toHaveAttribute('href', '/v2/album#year-2016');
    expect(link).toHaveAttribute('aria-current', 'location');
    expect(screen.queryByRole('img')).toBeNull();
  });

  test('is anchored and labelled by its heading', () => {
    renderChapter({ entry: entry(2020), onOpen: () => {} });
    const chapter = document.querySelector('#year-2020');
    expect(chapter).not.toBeNull();
    expect(chapter).toHaveAttribute('aria-labelledby', 'year-2020-label');
    expect(YEARS.length).toBeGreaterThan(0);
  });
});
