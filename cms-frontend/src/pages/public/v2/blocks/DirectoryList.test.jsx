import { describe, test, expect } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import DirectoryList from './DirectoryList';

const groups = [
  { id: 'churches', label: 'Churches', unit: 'churches', rows: Array.from({ length: 15 }, (_, i) => `Church ${i + 1}`) },
  { id: 'branches', label: 'Mission Branches', unit: 'branches', rows: ['Parañaque branch'] },
];

describe('DirectoryList', () => {
  test('previews twelve names before expanding the active group', async () => {
    render(<DirectoryList groups={groups} />);
    expect(screen.getAllByRole('tab')).toHaveLength(2);
    expect(screen.getAllByRole('listitem')).toHaveLength(12);
    await userEvent.click(screen.getByRole('button', { name: 'Show all 15' }));
    expect(screen.getAllByRole('listitem')).toHaveLength(15);
  });

  test('searches beyond the preview and announces the match count', () => {
    render(<DirectoryList groups={groups} />);
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'Church 15' } });
    expect(screen.getByRole('listitem')).toHaveTextContent('Church 15');
    expect(screen.getByText('1 of 15 churches')).toBeInTheDocument();
  });

  test('supports keyboard tab switching and ignores accents in search', () => {
    render(<DirectoryList groups={groups} />);
    fireEvent.keyDown(screen.getByRole('tab', { name: 'Churches' }), { key: 'ArrowRight' });
    expect(screen.getByRole('tab', { name: 'Mission Branches' })).toHaveFocus();
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'Paranaque' } });
    expect(screen.getByRole('listitem')).toHaveTextContent('Parañaque branch');
  });
});
