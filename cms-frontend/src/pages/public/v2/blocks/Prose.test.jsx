import { describe, test, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import Prose from './Prose';

describe('Prose', () => {
  test('renders its children inside a measured column', () => {
    render(
      <Prose>
        <h2>Church Identity</h2>
        <p>We are a body of believers.</p>
      </Prose>
    );

    expect(screen.getByRole('heading', { level: 2, name: /church identity/i })).toBeInTheDocument();
    const column = screen.getByText(/body of believers/i).closest('.v2-prose');
    expect(column).not.toBeNull();
  });

  test('keeps ids on headings so a contents rail can link to them', () => {
    render(
      <Prose>
        <h2 id="identity">Identity</h2>
      </Prose>
    );
    expect(screen.getByRole('heading', { name: 'Identity' })).toHaveAttribute('id', 'identity');
  });
});
