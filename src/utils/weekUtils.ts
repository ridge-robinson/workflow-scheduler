/**
 * Utility functions for working with Monday-Sunday weeks
 */

/**
 * Get the Monday of the week containing the given date
 */
export function getWeekStart(date: Date): Date {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1); // Adjust when day is Sunday
  return new Date(d.setDate(diff));
}

/**
 * Get the Sunday of the week containing the given date
 */
export function getWeekEnd(date: Date): Date {
  const weekStart = getWeekStart(date);
  const weekEnd = new Date(weekStart);
  weekEnd.setDate(weekEnd.getDate() + 6);
  weekEnd.setHours(23, 59, 59, 999); // End of Sunday
  return weekEnd;
}

/**
 * Get the week number (1-based) for a given date relative to a start date
 * Week 1 starts on the Monday of the week containing the start date
 */
export function getWeekNumber(date: Date, startDate: Date): number {
  const startWeekStart = getWeekStart(startDate);
  const dateWeekStart = getWeekStart(date);
  
  const diffTime = dateWeekStart.getTime() - startWeekStart.getTime();
  const diffWeeks = Math.floor(diffTime / (7 * 24 * 60 * 60 * 1000));
  
  return diffWeeks + 1; // 1-based week numbering
}

/**
 * Get the start date (Monday) for a given week number relative to a start date
 */
export function getWeekStartByNumber(weekNumber: number, startDate: Date): Date {
  const startWeekStart = getWeekStart(startDate);
  const weekStart = new Date(startWeekStart);
  weekStart.setDate(weekStart.getDate() + (weekNumber - 1) * 7);
  return weekStart;
}

/**
 * Get the end date (Sunday) for a given week number relative to a start date
 */
export function getWeekEndByNumber(weekNumber: number, startDate: Date): Date {
  const weekStart = getWeekStartByNumber(weekNumber, startDate);
  const weekEnd = new Date(weekStart);
  weekEnd.setDate(weekEnd.getDate() + 6);
  weekEnd.setHours(23, 59, 59, 999); // End of Sunday
  return weekEnd;
}

/**
 * Format a date range for a week (e.g., "Mon, Jan 1 - Sun, Jan 7")
 */
export function formatWeekRange(weekStart: Date, weekEnd: Date): string {
  const options: Intl.DateTimeFormatOptions = { weekday: 'short', month: 'short', day: 'numeric' };
  return `${weekStart.toLocaleDateString('en-US', options)} - ${weekEnd.toLocaleDateString('en-US', options)}`;
}

