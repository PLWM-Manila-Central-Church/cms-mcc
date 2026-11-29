import { afterEach, describe, expect, test, vi } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import WatchV2 from './WatchV2';

function renderWatch() {
  return render(<MemoryRouter initialEntries={['/v2/watch']}><WatchV2 /></MemoryRouter>);
}

const channels = ['Manila Central Church', 'Philippine Life Word Mission'];

afterEach(() => vi.unstubAllGlobals());

describe('WatchV2', () => {
  test('shows eight playlists per channel with the MCC archive in the first group', () => {
    renderWatch();

    for (const channel of channels) {
      expect(within(screen.getByRole('region', { name: channel })).getAllByRole('listitem')).toHaveLength(8);
    }

    const mcc = within(screen.getByRole('region', { name: channels[0] }));
    for (const presenter of ['Neri Estrella', 'Jayson Rolusta', 'Park Heung Soon']) {
      expect(mcc.getByRole('button', { name: new RegExp(`2025 .*Bible Seminar.*${presenter}`) })).toBeVisible();
    }
  });

  test('refreshes playlist metadata and places new MCC playlists after the featured eight', async () => {
    const freshThumbnail = 'https://i.ytimg.com/pl_c/PLe0YH-Ko78MA/updated.jpg';
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        success: true,
        data: {
          channels: {
            'manila-central-church': [
              { id: 'PLnewMcc', title: 'New MCC playlist', videoCount: 4 },
              { id: 'PLe0YH-Ko78MA', title: 'Updated 2026 Seminar', videoCount: 7, thumbnail: freshThumbnail },
            ],
            'philippine-life-word-mission': [
              { id: 'PLnewPlwm', title: 'New PLWM playlist', videoCount: 3 },
            ],
          },
          latestSermon: null,
        },
      }),
    }));
    renderWatch();
    const mcc = within(screen.getByRole('region', { name: channels[0] }));
    const plwm = within(screen.getByRole('region', { name: channels[1] }));
    const updated = await mcc.findByRole('button', { name: 'Updated 2026 Seminar' });

    expect(mcc.getAllByRole('listitem')).toHaveLength(8);
    expect(updated.closest('li')).toHaveAttribute('id', 'grand-bible-seminar-2026');
    expect(updated.querySelector('img')).toHaveAttribute('src', freshThumbnail);
    expect(within(updated).getByText('7 videos')).toBeVisible();
    expect(plwm.getByRole('button', { name: 'New PLWM playlist' })).toBeVisible();
    expect(mcc.queryByRole('button', { name: 'New MCC playlist' })).toBeNull();

    fireEvent.click(mcc.getByRole('button', { name: 'Show more playlists' }));
    expect(mcc.getAllByRole('listitem')[8]).toContainElement(mcc.getByRole('button', { name: 'New MCC playlist' }));
  });

  test.each([[channels[0], 13, 'Christian Family'], [channels[1], 30, '2025 Samuel Academy']])(
    '%s expands independently and focuses the first new card',
    (name, total, firstAdditional) => {
      renderWatch();
      const group = within(screen.getByRole('region', { name }));
      const other = within(screen.getByRole('region', { name: channels.find((channel) => channel !== name) }));

      fireEvent.click(group.getByRole('button', { name: 'Show more playlists' }));
      expect(group.getAllByRole('listitem')).toHaveLength(total);
      expect(other.getAllByRole('listitem')).toHaveLength(8);
      expect(group.getByRole('button', { name: firstAdditional })).toHaveFocus();

      fireEvent.click(group.getByRole('button', { name: 'Show fewer playlists' }));
      expect(group.getAllByRole('listitem')).toHaveLength(8);
    },
  );

  test.each([
    [/2026 Grand Bible Seminar \| Pastor Jayson Rolusta/, 'PLe0YH-Ko78MA'],
    [/Fruitful Beginning Series of 2026/, 'PLT0Pgr_m_NoINrW6p8UQxZ2xsYqUbhB6G'],
    [/Graceful Hymns Accompaniment/, 'PLT0Pgr_m_NoIPZwu67_lGQc8oWxarY_Zc'],
  ])('opens the selected playlist and keeps its YouTube link available', (name, id) => {
    const { container } = renderWatch();
    expect(container.querySelector('iframe')).toBeNull();

    const launch = screen.getByRole('button', { name });
    fireEvent.click(launch);
    const dialog = screen.getByRole('dialog', { name });
    const player = dialog.querySelector('iframe');

    expect(container.querySelectorAll('iframe')).toHaveLength(1);
    expect(new URL(player.src).searchParams.get('list')).toBe(id);
    expect(within(dialog).getByRole('link', { name: 'Open full playlist on YouTube' }))
      .toHaveAttribute('href', `https://www.youtube.com/playlist?list=${id}`);

    fireEvent.keyDown(dialog, { key: 'Escape' });
    expect(container.querySelector('iframe')).toBeNull();
    expect(launch).toHaveFocus();
  });

  test('keeps a usable card when its thumbnail fails', () => {
    renderWatch();
    const card = screen.getByRole('button', { name: 'Graceful Hymns Accompaniment' });

    fireEvent.error(card.querySelector('img'));

    expect(card.querySelector('img')).toBeNull();
    expect(within(card).getByText('Manila Central Church')).toBeVisible();
    expect(card).toBeEnabled();
  });
});
