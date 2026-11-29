import { afterEach, describe, test, expect, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import SermonHubV2 from './SermonHubV2';
import LatestSermonV2 from './LatestSermonV2';
import SundaySermonV2 from './SundaySermonV2';
import ChristianLifeV2 from './ChristianLifeV2';

const renderPage = (node) => render(<MemoryRouter>{node}</MemoryRouter>);

const newest = {
  id: 'newsermon01',
  title: 'A Message of Hope',
  publishedAt: '2026-11-21T06:00:00Z',
  thumbnail: 'https://i.ytimg.com/vi/newsermon01/hqdefault.jpg',
  embeddable: true,
};

function returnLatestSermon(latestSermon) {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
    ok: true,
    json: async () => ({ success: true, data: { latestSermon } }),
  }));
}

afterEach(() => vi.unstubAllGlobals());

describe('SermonHubV2', () => {
  test('links to the three sermon pages', () => {
    renderPage(<SermonHubV2 />);
    expect(screen.getByRole('link', { name: /latest sermon/i })).toHaveAttribute(
      'href',
      '/v2/sermon/latest'
    );
    expect(screen.getByRole('link', { name: /sunday sermon/i })).toHaveAttribute(
      'href',
      '/v2/sermon/sunday'
    );
    expect(screen.getByRole('link', { name: /christian life seminar/i })).toHaveAttribute(
      'href',
      '/v2/sermon/christian-life'
    );
  });

  test('shows the thumbnail, title, and date of the current published sermon', async () => {
    returnLatestSermon(newest);
    const { container } = renderPage(<SermonHubV2 />);
    expect(await screen.findByRole('heading', { name: newest.title })).toBeVisible();
    expect(container.querySelector('.v2-sermon-cover img')).toHaveAttribute('src', newest.thumbnail);
    expect(screen.getByText('November 21, 2026')).toHaveAttribute('datetime', newest.publishedAt);
  });
});

describe('LatestSermonV2', () => {
  test('offers the Sunday Sermon playlist when no verified recording is available', async () => {
    returnLatestSermon(null);
    const { container } = await act(async () => renderPage(<LatestSermonV2 />));
    expect(screen.getByRole('button', { name: /play sunday sermons/i })).toBeInTheDocument();
    expect(container.querySelector('.v2-embed-poster img')).toHaveAttribute('src', expect.stringContaining('ytimg.com'));
    expect(document.querySelector('iframe')).toBeNull();
  });

  test('plays the exact video represented by the refreshed thumbnail and title', async () => {
    returnLatestSermon(newest);
    const { container } = renderPage(<LatestSermonV2 />);
    const playButton = await screen.findByRole('button', { name: `Play ${newest.title}` });
    expect(container.querySelector('.v2-embed-poster img')).toHaveAttribute('src', newest.thumbnail);
    expect(screen.getByText('November 21, 2026')).toHaveAttribute('datetime', newest.publishedAt);

    fireEvent.click(playButton);
    const player = new URL(container.querySelector('iframe').src);
    expect(player.pathname).toBe(`/embed/${newest.id}`);
    expect(player.searchParams.get('start')).toBe('0');
  });

  test('opens the latest recording on YouTube when the embed is restricted', async () => {
    returnLatestSermon({ ...newest, embeddable: false });
    renderPage(<LatestSermonV2 />);
    expect(await screen.findByRole('heading', { name: newest.title })).toBeVisible();
    expect(screen.queryByRole('button', { name: /play/i })).toBeNull();
    expect(screen.getByRole('link', { name: 'Watch on YouTube' }))
      .toHaveAttribute('href', `https://www.youtube.com/watch?v=${newest.id}`);
    expect(document.querySelector('iframe')).toBeNull();
  });
});

describe('SundaySermonV2', () => {
  test('keeps both service times and their pastor', () => {
    renderPage(<SundaySermonV2 />);
    expect(screen.getByText('9:30 AM')).toBeInTheDocument();
    expect(screen.getByText('Filipino Sunday Service')).toBeInTheDocument();
    expect(screen.getByText('2:00 PM')).toBeInTheDocument();
    expect(screen.getByText('Korean Sunday Service')).toBeInTheDocument();
    expect(screen.getAllByText('Pastor Park HS')).toHaveLength(2);
  });

  test('links out to the channel', () => {
    renderPage(<SundaySermonV2 />);
    expect(screen.getByRole('link', { name: /view sermons on youtube/i })).toHaveAttribute(
      'href',
      'https://www.youtube.com/@PLWMManilaCentralChurch'
    );
  });
});

describe('ChristianLifeV2', () => {
  test('keeps the intro paragraph and two sermons', () => {
    const { container } = renderPage(<ChristianLifeV2 />);
    expect(screen.getByText(/teaching series that helps believers/i)).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: /play/i })).toHaveLength(1);
    expect(screen.getByRole('button', { name: /^Sermon 1 / })).toBeInTheDocument();
    expect(container.querySelector('.v2-embed-poster img').src).toContain('/vi/Y08A1zp1QH8/');
    fireEvent.click(screen.getByRole('button', { name: /^Sermon 2 / }));
    expect(container.querySelector('.v2-embed-poster img').src).toContain('/vi/tkGdumFkYPk/');
  });
});
