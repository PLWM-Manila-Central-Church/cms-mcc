import { describe, test, expect, vi, afterEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import IntroductionV2 from './IntroductionV2';

const renderPage = () =>
  render(
    <MemoryRouter>
      <IntroductionV2 />
    </MemoryRouter>
  );

describe('IntroductionV2', () => {
  afterEach(() => vi.unstubAllGlobals());
  test('keeps the three core commitments and their bodies', () => {
    renderPage();
    expect(screen.getByRole('heading', { name: /three core commitments/i })).toBeInTheDocument();
    expect(screen.getByText('Prove the existence of God')).toBeInTheDocument();
    expect(screen.getByText('Testify to the truthfulness of the Bible')).toBeInTheDocument();
    expect(screen.getByText('Preach the Gospel of Jesus Christ')).toBeInTheDocument();
    expect(screen.getByText(/you can meet the living god/i)).toBeInTheDocument();
  });

  test('groups the church address, pastor contacts and live cellgroup count', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ data: { cellGroups: 19 } }),
    }));
    renderPage();
    expect(screen.getAllByText(/lot 2 blk 2 filipinas ave/i)).toHaveLength(2);
    expect(screen.getByRole('link', { name: '0915-807-6300' })).toHaveAttribute('href', 'tel:09158076300');
    expect(await screen.findByText('19')).toBeInTheDocument();
  });

  test('links on to beliefs and church identity', () => {
    renderPage();
    expect(screen.getByRole('link', { name: /what we believe/i })).toHaveAttribute(
      'href',
      '/v2/introduction/beliefs'
    );
    expect(screen.getByRole('link', { name: /^church identity$/i })).toHaveAttribute(
      'href',
      '/v2/introduction/ci'
    );
  });
});
