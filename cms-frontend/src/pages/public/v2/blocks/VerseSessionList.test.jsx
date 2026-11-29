import { describe, test, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import VerseSessionList from './VerseSessionList';

const items = [
  {
    n: 1,
    title: 'God Who Created the Heavens and the Earth Is Alive',
    verse: 'Genesis 1:1',
    body: 'The Creator is not distant.',
  },
  {
    n: 2,
    title: 'Creation and Historical Events in the Bible',
    verse: 'Genesis 6',
    body: 'History confirms the record.',
  },
];

describe('VerseSessionList', () => {
  test('numbers each session and keeps verse and body', () => {
    render(<VerseSessionList items={items} />);

    expect(screen.getAllByRole('listitem')).toHaveLength(2);
    expect(screen.getByText('1')).toBeInTheDocument();
    expect(screen.getByText('God Who Created the Heavens and the Earth Is Alive')).toBeInTheDocument();
    expect(screen.getByText('Genesis 1:1')).toBeInTheDocument();
    expect(screen.getByText(/the creator is not distant/i)).toBeInTheDocument();
  });

  test('each item is labelled by its session number', () => {
    render(<VerseSessionList items={items} />);
    expect(screen.getByRole('listitem', { name: /session 2/i })).toBeInTheDocument();
  });
});
