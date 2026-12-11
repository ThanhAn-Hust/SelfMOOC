import { describe, it, expect } from 'vitest';
import {
  buildStudentExamSeed,
  seededShuffle,
  isSessionExpired,
  shouldDisqualify,
  computeRemainingSeconds,
} from '@/modules/assignments/services/exam-session.service';

describe('exam-session.service', () => {
  it('deterministically shuffles questions/options per student and differs across students', () => {
    const items = [1, 2, 3, 4, 5, 6, 7, 8];
    const seedA = buildStudentExamSeed(10, 101, 'test-secret-key-123456');
    const seedB = buildStudentExamSeed(10, 202, 'test-secret-key-123456');

    const shuffledA1 = seededShuffle(items, seedA);
    const shuffledA2 = seededShuffle(items, seedA);
    const shuffledB = seededShuffle(items, seedB);

    expect(shuffledA1).toEqual(shuffledA2);
    expect(shuffledA1).toHaveLength(items.length);
    expect([...shuffledA1].sort((a, b) => a - b)).toEqual(items);
    expect(shuffledA1).not.toEqual(shuffledB);
  });

  it('enforces server timer expiration with configurable grace window', () => {
    const expiresAt = new Date('2026-12-11T10:00:00Z');
    const withinGrace = new Date('2026-12-11T10:00:25Z').getTime();
    const pastGrace = new Date('2026-12-11T10:00:35Z').getTime();

    expect(isSessionExpired(expiresAt, withinGrace, 30)).toBe(false);
    expect(isSessionExpired(expiresAt, pastGrace, 30)).toBe(true);
    expect(isSessionExpired(null, pastGrace, 30)).toBe(false);

    expect(computeRemainingSeconds(expiresAt, new Date('2026-12-11T09:58:00Z').getTime())).toBe(120);
    expect(computeRemainingSeconds(expiresAt, pastGrace)).toBe(0);
  });

  it('disqualifies when violation count reaches threshold', () => {
    expect(shouldDisqualify(1, 3)).toBe(false);
    expect(shouldDisqualify(2, 3)).toBe(false);
    expect(shouldDisqualify(3, 3)).toBe(true);
    expect(shouldDisqualify(4, 3)).toBe(true);
  });
});
