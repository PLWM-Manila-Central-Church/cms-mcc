import { describe, test, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import ThisWeek from './ThisWeek';

describe('ThisWeek', () => {
  test('lists all four services with time, pastor and room', () => {
    render(
      <MemoryRouter>
        <ThisWeek />
      </MemoryRouter>
    );

    expect(screen.getAllByRole('listitem')).toHaveLength(4);
    expect(screen.getByText('Sunday 9:30–11:10 AM')).toBeInTheDocument();
    expect(screen.getByText('Korean Sunday Sermon Service')).toBeInTheDocument();
    expect(screen.getAllByText('Main Hall (3rd Floor)')).toHaveLength(2);
    expect(screen.getByText('Pastor Jayson Rolusta')).toBeInTheDocument();
  });

  test('renders the section heading', () => {
    render(
      <MemoryRouter>
        <ThisWeek />
      </MemoryRouter>
    );
    expect(screen.getByRole('heading', { level: 2, name: /service times/i })).toBeInTheDocument();
  });
});
