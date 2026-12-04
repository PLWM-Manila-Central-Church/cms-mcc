import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, expect, test, vi } from 'vitest';
import axiosInstance from '../../api/axiosInstance';
import ActivateMemberPage from './ActivateMemberPage';

vi.mock('../../api/axiosInstance', () => ({ default: { post: vi.fn() } }));

beforeEach(() => vi.clearAllMocks());

test('requests an activation link with an email and roster name', async () => {
  axiosInstance.post.mockResolvedValue({ data: { data: { message: 'Check your email.' } } });
  render(<MemoryRouter initialEntries={['/activate-member']}><ActivateMemberPage /></MemoryRouter>);
  fireEvent.change(screen.getByLabelText('Name as listed with the church'), { target: { value: 'Church Member' } });
  fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'member@example.com' } });
  fireEvent.click(screen.getByRole('button', { name: 'Email activation link' }));
  expect(await screen.findByRole('status')).toHaveTextContent('Check your email.');
  expect(axiosInstance.post).toHaveBeenCalledWith('/auth/member-activation/request', { name: 'Church Member', email: 'member@example.com' });
});

test('verifies the token in the URL fragment and shows review status', async () => {
  const token = 'a'.repeat(64);
  axiosInstance.post.mockResolvedValue({ data: { data: { message: 'A System Admin will review your membership.' } } });
  render(<MemoryRouter initialEntries={[`/activate-member#token=${token}`]}><ActivateMemberPage /></MemoryRouter>);
  fireEvent.change(screen.getByLabelText('New password'), { target: { value: 'MyPassword9' } });
  fireEvent.change(screen.getByLabelText('Confirm password'), { target: { value: 'MyPassword9' } });
  fireEvent.click(screen.getByRole('button', { name: 'Verify and continue' }));
  expect(await screen.findByRole('status')).toHaveTextContent('review your membership');
  expect(axiosInstance.post).toHaveBeenCalledWith('/auth/member-activation/confirm', { token, new_password: 'MyPassword9' });
});
