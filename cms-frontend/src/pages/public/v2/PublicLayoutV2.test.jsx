import { describe, test, expect, vi, beforeEach } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import PublicLayoutV2 from './PublicLayoutV2';

const renderLayout = () =>
  render(
    <MemoryRouter>
      <PublicLayoutV2>
        <section>content</section>
      </PublicLayoutV2>
    </MemoryRouter>
  );

describe('PublicLayoutV2', () => {
  beforeEach(() => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  test('exposes a navigation landmark with the five V2 links', () => {
    renderLayout();
    const nav = screen.getByRole('navigation');
    expect(within(nav).getByRole('link', { name: /bible seminar/i })).toHaveAttribute(
      'href',
      '/v2/bible-seminar'
    );
    expect(within(nav).getByRole('link', { name: /^sermons$/i })).toHaveAttribute(
      'href',
      '/v2/sermon'
    );
    expect(within(nav).getByRole('link', { name: /world mission/i })).toHaveAttribute(
      'href',
      '/v2/world-mission'
    );
    expect(within(nav).getByRole('link', { name: /^about$/i })).toHaveAttribute(
      'href',
      '/v2/introduction'
    );
    expect(within(nav).getByRole('link', { name: /^album$/i })).toHaveAttribute(
      'href',
      '/v2/album'
    );
  });

  test('marks the current section in the nav', () => {
    render(
      <MemoryRouter initialEntries={['/v2/sermon/sunday']}>
        <PublicLayoutV2>
          <section>content</section>
        </PublicLayoutV2>
      </MemoryRouter>
    );

    const nav = screen.getByRole('navigation');
    expect(within(nav).getByRole('link', { name: /^sermons$/i })).toHaveAttribute(
      'aria-current',
      'page'
    );
    expect(within(nav).getByRole('link', { name: /^album$/i })).not.toHaveAttribute('aria-current');
  });

  test('member login links to the V2 notice', () => {
    renderLayout();
    expect(within(screen.getByRole('navigation', { name: 'Main' })).getByRole('link', { name: /member login/i })).toHaveAttribute('href', '/v2/login');
  });

  test('the footer links to the Watch page', () => {
    renderLayout();
    const footer = within(screen.getByRole('contentinfo'));
    expect(footer.getByRole('link', { name: 'Watch', exact: true })).toHaveAttribute('href', '/v2/watch');
  });

  test('shows eight language choices and preserves the selection', async () => {
    renderLayout();
    const select = screen.getByRole('combobox', { name: 'Language' });
    expect(within(select).getAllByRole('option')).toHaveLength(8);
    expect(within(select).getByRole('option', { name: '한국어' })).toBeInTheDocument();
    await userEvent.selectOptions(select, 'tl');
    expect(select).toHaveValue('tl');
    expect(localStorage.getItem('plwm_lang')).toBe('tl');
    await userEvent.selectOptions(select, 'en');
  });

  test('footer carries the address and a tel link', () => {
    renderLayout();
    expect(screen.getByText(/Parañaque City/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /\(02\) 7745-6212/ })).toHaveAttribute(
      'href',
      'tel:0277456212'
    );
  });

  test('renders children inside the main landmark', () => {
    renderLayout();
    expect(screen.getByRole('main')).toHaveTextContent('content');
  });
});
