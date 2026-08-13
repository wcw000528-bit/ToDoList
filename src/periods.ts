import type { PlanType } from './shared/types';

const pad = (value: number) => String(value).padStart(2, '0');

export function localDateKey(date: Date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function mondayOf(date: Date) {
  const result = new Date(date);
  const offset = (result.getDay() + 6) % 7;
  result.setDate(result.getDate() - offset);
  result.setHours(0, 0, 0, 0);
  return result;
}

export function periodKey(type: PlanType, date: Date) {
  if (type === 'day') return localDateKey(date);
  if (type === 'week') return localDateKey(mondayOf(date));
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}`;
}

export function shiftPeriod(type: PlanType, date: Date, direction: -1 | 1) {
  const result = new Date(date);
  if (type === 'day') result.setDate(result.getDate() + direction);
  if (type === 'week') result.setDate(result.getDate() + direction * 7);
  if (type === 'month') result.setMonth(result.getMonth() + direction);
  return result;
}

export function periodLabel(type: PlanType, date: Date) {
  if (type === 'day') return dayPlanLabel(date);
  if (type === 'month') return new Intl.DateTimeFormat('zh-CN', { year: 'numeric', month: 'long' }).format(date);
  return `${date.getMonth() + 1}月 第${weekOfMonth(date)}周`;
}

export function dayPlanLabel(date: Date, reference = new Date()) {
  const selected = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const current = new Date(reference.getFullYear(), reference.getMonth(), reference.getDate());
  const dayDifference = Math.round((selected.getTime() - current.getTime()) / (24 * 60 * 60 * 1000));
  if (dayDifference === 0) return '今天';
  if (dayDifference === -1) return '昨天';
  if (dayDifference === 1) return '明天';
  return `${date.getMonth() + 1}月${date.getDate()}日 周${['日', '一', '二', '三', '四', '五', '六'][date.getDay()]}`;
}

export function weekOfMonth(date: Date) {
  const monday = mondayOf(date);
  const firstDay = new Date(date.getFullYear(), date.getMonth(), 1);
  const firstMonday = new Date(firstDay);
  firstMonday.setDate(firstDay.getDate() + ((8 - firstDay.getDay()) % 7));
  if (monday < firstMonday) return 1;
  return Math.floor((monday.getTime() - firstMonday.getTime()) / (7 * 24 * 60 * 60 * 1000)) + 1;
}

export function isSameLocalDay(left: Date, right: Date) {
  return localDateKey(left) === localDateKey(right);
}

export function calendarDays(date: Date) {
  const firstDay = new Date(date.getFullYear(), date.getMonth(), 1);
  const start = new Date(firstDay);
  start.setDate(1 - ((firstDay.getDay() + 6) % 7));
  return Array.from({ length: 42 }, (_, index) => {
    const day = new Date(start);
    day.setDate(start.getDate() + index);
    return day;
  });
}
