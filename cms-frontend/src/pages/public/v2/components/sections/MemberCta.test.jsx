import { describe, test, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import MemberCta from './MemberCta';

describe('MemberCta', () => {
  test('sends the visitor to the introduction page', () => {
    render(
      <MemoryRouter>
        <MemberCta />
      </MemoryRouter>
    );

    expect(screen.getByRole('heading', { level: 2, name: /become a member/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /learn more/i })).toHaveAttribute(
      'href',
      '/introduction'
    );
  });

  test('lists the three invitations', () => {
    render(
      <MemoryRouter>
        <MemberCta />
      </MemoryRouter>
    );
    expect(screen.getByText('Join our church family')).toBeInTheDocument();
    expect(screen.getByText('Experience Fellowship')).toBeInTheDocument();
    expect(screen.getByText('Grow through Retreat')).toBeInTheDocument();
  });
});
