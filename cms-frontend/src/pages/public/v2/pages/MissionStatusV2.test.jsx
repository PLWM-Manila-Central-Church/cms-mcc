import { describe, test, expect } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import MissionStatusV2 from './MissionStatusV2';
import { CHURCHES, MISSION_BRANCHES } from '../../../../data/missionDirectory';

const renderPage = () =>
  render(
    <MemoryRouter>
      <MissionStatusV2 />
    </MemoryRouter>
  );

describe('MissionStatusV2', () => {
  test('keeps the V1 counts exactly', () => {
    expect(CHURCHES).toHaveLength(108);
    expect(MISSION_BRANCHES).toHaveLength(60);
  });

  test('shows both stats and both tabs', () => {
    renderPage();
    expect(screen.getByText('108')).toBeInTheDocument();
    expect(screen.getByText('60')).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /churches/i })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /mission branches/i })).toBeInTheDocument();
  });

  test('the first tab previews twelve churches and can expand to show all', async () => {
    renderPage();
    const panel = screen.getByRole('tabpanel', { name: /churches/i });
    expect(within(panel).getByText('Manila Central Church')).toBeInTheDocument();
    expect(within(panel).getAllByRole('listitem')).toHaveLength(12);
    await userEvent.click(within(panel).getByRole('button', { name: 'Show all 108' }));
    expect(within(panel).getAllByRole('listitem')).toHaveLength(108);
  });

  test('switching to branches keeps the count and the full list available', async () => {
    renderPage();
    await userEvent.click(screen.getByRole('tab', { name: /mission branches/i }));
    const panel = screen.getByRole('tabpanel', { name: /mission branches/i });
    expect(within(panel).getAllByRole('listitem')).toHaveLength(12);
    await userEvent.click(within(panel).getByRole('button', { name: 'Show all 60' }));
    expect(within(panel).getAllByRole('listitem')).toHaveLength(60);
    expect(within(panel).getByText('60 branches')).toBeInTheDocument();
  });
});
