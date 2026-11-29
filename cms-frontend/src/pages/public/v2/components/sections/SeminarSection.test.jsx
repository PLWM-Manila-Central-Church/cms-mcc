import { describe, test, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import SeminarSection from './SeminarSection';

describe('SeminarSection', () => {
  test('renders five numbered sessions in order', () => {
    render(
      <MemoryRouter>
        <SeminarSection />
      </MemoryRouter>
    );

    const items = screen.getAllByRole('listitem', { name: /session/i });
    expect(items).toHaveLength(5);
    expect(items[0]).toHaveTextContent('God Who Created the Heavens and the Earth Is Alive');
    expect(items[4]).toHaveTextContent("What Is the End of Human History and God's Kingdom?");
  });

  test('shows the three proof points and the CTA', () => {
    render(
      <MemoryRouter>
        <SeminarSection />
      </MemoryRouter>
    );

    expect(screen.getByText('Prove the existence of God')).toBeInTheDocument();
    expect(screen.getByText('Testify to the truthfulness of the Bible')).toBeInTheDocument();
    expect(screen.getByText('Preach the Gospel of Jesus Christ')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /learn more/i })).toHaveAttribute(
      'href',
      '/bible-seminar'
    );
  });
});
