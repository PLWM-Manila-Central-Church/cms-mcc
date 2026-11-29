import { describe, test, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import BeliefsV2 from './BeliefsV2';
import { BELIEFS } from '../../../../data/beliefs';

const renderPage = () =>
  render(
    <MemoryRouter>
      <BeliefsV2 />
    </MemoryRouter>
  );

describe('BeliefsV2', () => {
  test('renders every preserved belief as a readable section', () => {
    renderPage();
    const headings = screen.getAllByRole('heading', { level: 2 });
    expect(headings.map((heading) => heading.textContent)).toEqual(BELIEFS.map(({ title }) => title));
  });

  test('keeps the belief bodies', () => {
    renderPage();
    expect(
      screen.getByText(/the old and new testaments of the bible are the complete word of god/i)
    ).toBeInTheDocument();
  });

  test('table of contents links to all eight sections', () => {
    renderPage();
    const toc = screen.getByRole('navigation', { name: /on this page/i });
    expect(toc.querySelectorAll('a')).toHaveLength(8);
  });

  test('each row is anchored for the TOC', () => {
    renderPage();
    const sections = document.querySelectorAll('[data-belief]');
    expect(sections).toHaveLength(8);
  });
});
