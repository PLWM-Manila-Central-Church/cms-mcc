import { describe, test, expect } from 'vitest';
import { SERVICES, MISSION, SEMINAR, PASTORS, FILM } from './content';

describe('site copy', () => {
  test('copy carries the V1 facts', () => {
    expect(SERVICES).toHaveLength(4);
    expect(SERVICES.map((s) => s.time)).toEqual([
      'Sunday 9:30–11:10 AM',
      'Sunday 2:00–4:00 PM',
      'Wednesday 7:00–9:00 PM',
      'Saturday 2:00 PM & 7:00 PM',
    ]);
    expect(MISSION.stats.map((s) => s.value)).toEqual(['108', '60', '3']);
    expect(SEMINAR.topics).toHaveLength(5);
    expect(SEMINAR.topics[0].title).toBe('God Who Created the Heavens and the Earth Is Alive');
    expect(SEMINAR.proofs).toHaveLength(3);
    expect(PASTORS.map((p) => p.phone)).toEqual(['0915-807-6300', '0948-425-8472', '0938-891-0092']);
    expect(FILM.videoId).toBe('VBoIr2mvedM');
  });
});
