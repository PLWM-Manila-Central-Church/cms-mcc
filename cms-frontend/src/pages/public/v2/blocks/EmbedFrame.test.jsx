import { afterEach, describe, test, expect, vi } from 'vitest';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import EmbedFrame from './EmbedFrame';

function stubYouTube() {
  const sessions = [];
  class Player {
    constructor(frame, { events }) {
      this.events = events;
      this.loadVideoById = vi.fn();
      this.loadPlaylist = vi.fn();
      this.getPlaylistIndex = vi.fn().mockReturnValue(0);
      this.getPlaylist = vi.fn().mockReturnValue(['blocked', 'available']);
      this.getCurrentTime = vi.fn().mockReturnValue(56);
      this.seekTo = vi.fn();
      this.destroy = vi.fn(() => frame.remove());
      sessions.push(this);
      queueMicrotask(() => events.onReady({ target: this }));
    }
  }
  vi.stubGlobal('YT', { Player, PlayerState: { PLAYING: 1 } });
  return sessions;
}

afterEach(() => vi.unstubAllGlobals());

describe('EmbedFrame', () => {
  test('ships no iframe until the visitor asks for it', () => {
    render(<EmbedFrame kind="video" id="tkGdumFkYPk" title="Christian Life Seminar — Sermon 2" />);

    expect(document.querySelector('iframe')).toBeNull();
    expect(screen.getByRole('button', { name: /play/i })).toBeInTheDocument();
  });

  test('video kind embeds the single video', async () => {
    render(<EmbedFrame kind="video" id="tkGdumFkYPk" title="Sermon 2" />);
    await userEvent.click(screen.getByRole('button', { name: /play/i }));

    const frame = document.querySelector('iframe');
    expect(frame).not.toBeNull();
    expect(frame.src).toContain('/embed/tkGdumFkYPk');
    expect(frame).toHaveAttribute('title', 'Sermon 2');
  });

  test('playlist kind embeds the series', async () => {
    render(
      <EmbedFrame kind="playlist" id="PLT0Pgr_m_NoI2Y9-ACC5Je43gHaGHEyKK" title="Sunday Sermons" />
    );
    await userEvent.click(screen.getByRole('button', { name: /play/i }));

    const frame = document.querySelector('iframe');
    expect(frame.src).toContain('videoseries');
    expect(frame.src).toContain('list=PLT0Pgr_m_NoI2Y9-ACC5Je43gHaGHEyKK');
  });

  test('the poster is decorative to assistive tech', () => {
    const { container } = render(<EmbedFrame kind="video" id="x" title="T" poster="/mk.png" />);
    const poster = container.querySelector('img');
    expect(poster).toHaveAttribute('alt', '');
    expect(poster).toHaveAttribute('aria-hidden', 'true');
  });

  test('replaces a failed video thumbnail with the church logo', () => {
    const { container } = render(<EmbedFrame id="tkGdumFkYPk" title="Sermon 2" />);
    fireEvent.error(container.querySelector('.v2-embed-poster img'));
    expect(container.querySelector('.v2-embed-poster img')).toHaveAttribute('src', '/v2/mcc-white.png');
    expect(screen.getByRole('button', { name: 'Play Sermon 2' })).toBeEnabled();
  });

  test('resets once at the start and creates a fresh player after a history restore', async () => {
    const sessions = stubYouTube();
    const { container } = render(<EmbedFrame id="tkGdumFkYPk" title="Sermon 2" />);
    fireEvent.click(screen.getByRole('button', { name: 'Play Sermon 2' }));

    await waitFor(() => {
      expect(sessions[0]?.loadVideoById).toHaveBeenCalledWith({ videoId: 'tkGdumFkYPk', startSeconds: 0 });
    });
    const first = sessions[0];
    act(() => {
      first.events.onStateChange({ target: first, data: 1 });
      first.events.onStateChange({ target: first, data: 1 });
    });
    expect(first.seekTo).toHaveBeenCalledExactlyOnceWith(0, true);

    fireEvent(window, new PageTransitionEvent('pagehide', { persisted: true }));
    expect(first.destroy).toHaveBeenCalledTimes(1);
    expect(container.querySelector('iframe')).toBeNull();
    fireEvent(window, new PageTransitionEvent('pageshow', { persisted: true }));

    fireEvent.click(screen.getByRole('button', { name: 'Play Sermon 2' }));
    await waitFor(() => {
      expect(sessions[1]?.loadVideoById).toHaveBeenCalledWith({ videoId: 'tkGdumFkYPk', startSeconds: 0 });
    });
  });

  test('starts a playlist at the first playable entry and offers its link if nothing can play', async () => {
    const sessions = stubYouTube();
    render(<EmbedFrame kind="playlist" id="PLe0YH-Ko78MA" title="Bible Seminar" playOnMount />);

    await waitFor(() => {
      expect(sessions[0]?.loadPlaylist).toHaveBeenCalledWith({
        listType: 'playlist', list: 'PLe0YH-Ko78MA', index: 0, startSeconds: 0,
      });
    });
    const player = sessions[0];
    act(() => player.events.onError({ target: player, data: 101 }));
    expect(player.loadPlaylist).toHaveBeenLastCalledWith({
      listType: 'playlist', list: 'PLe0YH-Ko78MA', index: 1, startSeconds: 0,
    });

    act(() => player.events.onError({ target: player, data: 100 }));
    expect(screen.getByRole('status')).toHaveTextContent('Playback is available on YouTube.');
    expect(screen.getByRole('link', { name: 'Open full playlist on YouTube' }))
      .toHaveAttribute('href', 'https://www.youtube.com/playlist?list=PLe0YH-Ko78MA');
    expect(document.querySelector('iframe')).toBeNull();
  });
});
