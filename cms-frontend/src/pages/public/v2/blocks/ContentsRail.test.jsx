import { describe, test, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import ContentsRail from './ContentsRail';

const items = [
  { id: 'identity', label: 'Identity' },
  { id: 'vision', label: 'Vision' },
  { id: 'values', label: 'Values' },
];

describe('ContentsRail', () => {
  test('links to every section', () => {
    render(<ContentsRail items={items} />);

    expect(screen.getByRole('navigation', { name: /on this page/i })).toBeInTheDocument();
    expect(screen.getAllByRole('link')).toHaveLength(3);
    expect(screen.getByRole('link', { name: 'Vision' })).toHaveAttribute('href', '#vision');
  });

  test('marks the active section when told which one is in view', () => {
    render(<ContentsRail items={items} activeId="vision" />);
    expect(screen.getByRole('link', { name: 'Vision' })).toHaveAttribute('aria-current', 'location');
    expect(screen.getByRole('link', { name: 'Identity' })).not.toHaveAttribute('aria-current');
  });
});
