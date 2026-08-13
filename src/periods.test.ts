import { describe, expect, it } from 'vitest';
import { calendarDays, dayPlanLabel, mondayOf, periodKey, periodLabel, shiftPeriod, weekOfMonth } from './periods';

describe('period helpers', () => {
  it('uses a local calendar key for day plans', () => {
    expect(periodKey('day', new Date(2026, 0, 5))).toBe('2026-01-05');
  });

  it('uses Monday as the first day of a week across year boundaries', () => {
    expect(periodKey('week', new Date(2026, 0, 1))).toBe('2025-12-29');
    expect(mondayOf(new Date(2026, 0, 4)).getDay()).toBe(1);
  });

  it('moves months and days across boundaries', () => {
    expect(periodKey('month', shiftPeriod('month', new Date(2026, 0, 15), -1))).toBe('2025-12');
    expect(periodKey('day', shiftPeriod('day', new Date(2025, 11, 31), 1))).toBe('2026-01-01');
  });

  it('labels Monday-based weeks within a month in sequence', () => {
    expect(weekOfMonth(new Date(2026, 7, 3))).toBe(1);
    expect(weekOfMonth(new Date(2026, 7, 10))).toBe(2);
    expect(weekOfMonth(new Date(2026, 7, 31))).toBe(5);
  });

  it('builds a Monday-first six-row calendar', () => {
    const days = calendarDays(new Date(2026, 7, 1));
    expect(days).toHaveLength(42);
    expect(days[0].getDay()).toBe(1);
  });

  it('uses relative day labels only around the current day', () => {
    const today = new Date(2026, 7, 7);
    expect(dayPlanLabel(new Date(2026, 7, 7), today)).toBe('今天');
    expect(dayPlanLabel(new Date(2026, 7, 6), today)).toBe('昨天');
    expect(dayPlanLabel(new Date(2026, 7, 8), today)).toBe('明天');
    expect(dayPlanLabel(new Date(2026, 7, 9), today)).toBe('8月9日 周日');
  });

  it('includes the month in week plan labels', () => {
    expect(periodLabel('week', new Date(2026, 7, 3))).toBe('8月 第1周');
    expect(periodLabel('week', new Date(2026, 7, 10))).toBe('8月 第2周');
  });
});
