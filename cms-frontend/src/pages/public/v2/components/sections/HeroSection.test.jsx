import { describe, test, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import HeroSection from './HeroSection';

describe('HeroSection', () => {
  test('welcomes visitors and leads them to the V2 Bible Seminar', () => {
    render(<MemoryRouter><HeroSection /></MemoryRouter>);

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Manila Central Church');
    expect(screen.getByRole('link', { name: 'Explore Bible Seminar' })).toHaveAttribute('href', '/v2/bible-seminar');
    expect(screen.getByRole('img', { name: /church building/i })).toHaveAttribute('src', '/mcc.jpg');
  });
});
