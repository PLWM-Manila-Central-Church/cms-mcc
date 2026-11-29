import { describe, test, expect, vi, beforeEach, afterEach } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import EventsSection from './EventsSection';

const renderSection = () =>
  render(
    <MemoryRouter>
      <EventsSection />
    </MemoryRouter>
  );

const payload = (upcomingEvents) => ({
  ok: true,
  json: async () => ({ data: { cellGroups: 19, upcomingEvents } }),
});

describe('EventsSection', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  test('dedupes recurring services and shows the time instead of a dead CTA', async () => {
    fetch.mockResolvedValue(
      payload([
        {
          id: 1,
          title: 'Filipino Sunday Sermon Service',
          start_date: '2026-11-22',
          start_time: '09:30:00',
        },
        {
          id: 2,
          title: 'CG 22 Sampaloc',
          start_date: '2026-11-19',
          start_time: '19:00:00',
          location: null,
          description: 'Fellowship night',
        },
      ])
    );

    renderSection();

    expect(await screen.findByText('CG 22 Sampaloc')).toBeInTheDocument();
    expect(screen.queryByText('Filipino Sunday Sermon Service')).toBeNull();
    expect(screen.getByText('7:00 PM')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /learn more/i })).toBeNull();
  });

  test('a null location renders no pin row and never prints NaN', async () => {
    fetch.mockResolvedValue(
      payload([
        {
          id: 3,
          title: 'CG 31 CA',
          start_date: '2026-11-20',
          start_time: '19:00:00',
          location: null,
        },
      ])
    );

    renderSection();

    await screen.findByText('CG 31 CA');
    expect(screen.queryByText(/undefined|NaN|null/i)).toBeNull();
  });

  test('renders the empty state when the feed is empty', async () => {
    fetch.mockResolvedValue(payload([]));
    renderSection();
    expect(await screen.findByText(/no upcoming events/i)).toBeInTheDocument();
  });

  test('distinguishes a failed request from an empty schedule and can retry', async () => {
    fetch.mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce(payload([]));
    renderSection();
    expect(await screen.findByText(/temporarily unavailable/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByText(/no upcoming events/i)).toBeInTheDocument();
  });

  test('previews three events and can expand the list', async () => {
    fetch.mockResolvedValue(payload([1, 2, 3, 4].map((id) => ({
      id, title: `Event ${id}`, start_date: '2026-11-30', end_date: '2026-12-05',
    }))));
    renderSection();
    await screen.findByText('Event 1');
    expect(screen.getAllByRole('listitem')).toHaveLength(3);
    expect(screen.getAllByText('Nov 30 – Dec 5')).toHaveLength(3);
    fireEvent.click(screen.getByRole('button', { name: 'Show all events' }));
    expect(screen.getAllByRole('listitem')).toHaveLength(4);
    expect(screen.getByText('Event 4')).toBeInTheDocument();
  });

  test('the list is announced politely', async () => {
    fetch.mockResolvedValue(
      payload([{ id: 4, title: 'Praise Night', start_date: '2026-11-25', start_time: '18:00:00' }])
    );
    renderSection();
    await screen.findByText('Praise Night');
    expect(screen.getByRole('list')).toHaveAttribute('aria-live', 'polite');
  });
});
