import { describe, test, expect } from 'vitest';
import { dedupeEvents, formatEventDate, formatEventTime, EVENT_GRADIENTS } from './events';

describe('event helpers', () => {
  test('drops recurring service duplicates', () => {
    const feed = [{ title: 'Filipino Sunday Sermon Service' }, { title: 'CG 22 Sampaloc' }];
    expect(dedupeEvents(feed, ['Filipino Sunday Sermon Service'])).toEqual([{ title: 'CG 22 Sampaloc' }]);
  });

  test('dedupe is case and whitespace tolerant', () => {
    const feed = [{ title: '  filipino sunday sermon service ' }, { title: 'Praise Night' }];
    expect(dedupeEvents(feed, ['Filipino Sunday Sermon Service'])).toEqual([{ title: 'Praise Night' }]);
  });

  test('formats single and ranged dates', () => {
    expect(formatEventDate({ start_date: '2026-11-19' })).toBe('Nov 19');
    expect(formatEventDate({ start_date: '2026-11-19', end_date: '2026-11-21' })).toBe('Nov 19–21');
  });

  test('same start and end date renders once', () => {
    expect(formatEventDate({ start_date: '2026-11-19', end_date: '2026-11-19' })).toBe('Nov 19');
  });

  test('formats a null time as null, not NaN', () => {
    expect(formatEventTime({ start_time: '19:00:00' })).toBe('7:00 PM');
    expect(formatEventTime({ start_time: '09:30:00' })).toBe('9:30 AM');
    expect(formatEventTime({})).toBeNull();
    expect(formatEventTime({ start_time: 'not-a-time' })).toBeNull();
  });

  test('exposes five gradient fallbacks', () => {
    expect(EVENT_GRADIENTS).toHaveLength(5);
    EVENT_GRADIENTS.forEach((g) => expect(g).toMatch(/linear-gradient/));
  });
});
