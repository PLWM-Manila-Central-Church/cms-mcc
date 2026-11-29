import { describe, test, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import fs from 'node:fs';
import path from 'node:path';
import HomePageV2 from './HomePageV2';

const css = () => fs.readFileSync(path.join(process.cwd(), 'src/pages/public/v2/v2.css'), 'utf8');

describe('accessibility', () => {
  beforeEach(() => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ data: { cellGroups: 19, upcomingEvents: [] } }),
      })
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  test('every rendered image has alt text or is hidden from assistive tech', async () => {
    render(
      <MemoryRouter>
        <HomePageV2 />
      </MemoryRouter>
    );

    await screen.findByText(/no upcoming events/i);
    const images = Array.from(document.querySelectorAll('img'));
    expect(images.length).toBeGreaterThan(0);
    images.forEach((image) => {
      const hasAlt = image.hasAttribute('alt');
      const hidden = image.getAttribute('aria-hidden') === 'true';
      expect(hasAlt || hidden).toBe(true);
    });
  });

  test('focus rings are surface-dependent', () => {
    const sheet = css();
    expect(sheet).toMatch(/outline: 2px solid var\(--v2-focus\)/);
    expect(sheet).toMatch(/--v2-focus: var\(--v2-blue\)/);
    expect(sheet).toMatch(/\.v2-root \.v2-dark \{ --v2-focus: var\(--v2-sky\)/);
  });

  test('there is exactly one h1', async () => {
    render(
      <MemoryRouter>
        <HomePageV2 />
      </MemoryRouter>
    );
    await screen.findByText(/no upcoming events/i);
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
  });

  test('the skip link targets the main landmark', async () => {
    render(
      <MemoryRouter>
        <HomePageV2 />
      </MemoryRouter>
    );
    await screen.findByText(/no upcoming events/i);
    expect(screen.getByRole('link', { name: /skip to content/i })).toHaveAttribute('href', '#v2-main');
    expect(screen.getByRole('main')).toHaveAttribute('id', 'v2-main');
  });

  test('reduced-motion rules exist', () => {
    expect(css()).toMatch(/@media \(prefers-reduced-motion: reduce\)/);
  });
});
