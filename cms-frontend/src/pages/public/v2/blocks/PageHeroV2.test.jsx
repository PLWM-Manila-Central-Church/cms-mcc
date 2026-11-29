import { describe, test, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import PageHeroV2 from './PageHeroV2';

const renderHero = () =>
  render(
    <MemoryRouter>
      <PageHeroV2
        title="Manila Central Church"
        deck="The mother church of PLWM."
        breadcrumbs={[
          { label: 'Home', href: '/v2' },
          { label: 'Introduction' },
        ]}
      />
    </MemoryRouter>
  );

describe('PageHeroV2', () => {
  test('renders a compact title and deck', () => {
    renderHero();
    expect(screen.getByRole('heading', { level: 1, name: /manila central church/i })).toBeInTheDocument();
    expect(screen.getByText(/mother church of plwm/i)).toBeInTheDocument();
  });

  test('breadcrumbs link everything except the current page', () => {
    renderHero();
    expect(screen.getByRole('link', { name: 'Home' })).toHaveAttribute('href', '/v2');
    expect(screen.queryByRole('link', { name: 'Introduction' })).toBeNull();
    expect(screen.getByText('Introduction', { selector: '[aria-current="page"]' })).toBeInTheDocument();
  });

  test('the breadcrumb list is labelled', () => {
    renderHero();
    expect(screen.getByRole('navigation', { name: /breadcrumb/i })).toBeInTheDocument();
  });
});
