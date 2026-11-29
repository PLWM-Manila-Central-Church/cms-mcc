import { describe, test, expect } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import BibleSeminarV2 from './BibleSeminarV2';
import BibleSeminarAdultsV2 from './BibleSeminarAdultsV2';

const renderPage = (node) => render(<MemoryRouter>{node}</MemoryRouter>);

describe('BibleSeminarV2', () => {
  test('keeps the five topics with verse and body', () => {
    renderPage(<BibleSeminarV2 />);
    expect(screen.getAllByRole('listitem', { name: /session/i })).toHaveLength(5);
    expect(screen.getByText('Genesis 1:1')).toBeInTheDocument();
    expect(screen.getByText(/only the almighty one who dwells in the eternal realm/i)).toBeInTheDocument();
  });

  test('keeps the three proofs', () => {
    renderPage(<BibleSeminarV2 />);
    expect(screen.getByText('Prove the existence of God')).toBeInTheDocument();
    expect(screen.getByText("Testify to the Bible's truth")).toBeInTheDocument();
    expect(screen.getByText('Preach the Gospel of Jesus Christ')).toBeInTheDocument();
  });

  test('keeps the Luke 12 card and links to the adults series', () => {
    renderPage(<BibleSeminarV2 />);
    expect(screen.getByText(/the greatest problem in life/i)).toBeInTheDocument();
    expect(screen.getByText(/luke 12:20–21/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /watch the adult sessions/i })).toHaveAttribute(
      'href',
      '/v2/bible-seminar/adults'
    );
  });
});

describe('BibleSeminarAdultsV2', () => {
  test('uses one player with the selected video thumbnail and starts at zero', () => {
    const { container } = renderPage(<BibleSeminarAdultsV2 />);
    expect(screen.getAllByRole('button', { name: /play/i })).toHaveLength(1);
    expect(document.querySelector('iframe')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /^Session 3/ }));
    expect(container.querySelector('.v2-embed-poster img').src).toContain('/vi/A1RAGMqa3iI/');
    fireEvent.click(screen.getByRole('button', { name: /play what is god's purpose/i }));
    expect(document.querySelector('iframe').src).toContain('/A1RAGMqa3iI?');
    expect(new URL(document.querySelector('iframe').src).searchParams.get('start')).toBe('0');
    fireEvent.click(screen.getByRole('button', { name: /^Session 5/ }));
    expect(document.querySelector('iframe')).toBeNull();
  });

  test('keeps the intro and all five session titles', () => {
    renderPage(<BibleSeminarAdultsV2 />);
    expect(screen.getByText(/five video sessions from creation/i)).toBeInTheDocument();
    expect(screen.getByText("What Is God's Purpose in Choosing Israel?")).toBeInTheDocument();
    expect(screen.getAllByText(/session 5/i).length).toBeGreaterThan(0);
  });
});
