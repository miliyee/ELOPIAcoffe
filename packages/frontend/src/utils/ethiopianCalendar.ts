/**
 * Ethiopian Calendar Utilities
 * Converts Gregorian dates to Ethiopian calendar dates
 */

export interface EthiopianDate {
  year: number;
  month: number;
  day: number;
  monthName: string;
  dayName: string;
}

const ETHIOPIAN_MONTHS = [
  'Meskerem', 'Tikimt', 'Hidar', 'Tahsas', 'Tir', 'Yekatit',
  'Megabit', 'Miazia', 'Ginbot', 'Sene', 'Hamle', 'Nehase', 'Pagumen'
];

const ETHIOPIAN_DAYS = [
  'Ehud', 'Segno', 'Maksegno', 'Erob', 'Hamus', 'Arb', 'Kidame'
];

/**
 * Convert Gregorian date to Ethiopian date
 * Ethiopian calendar is approximately 7-8 years behind Gregorian
 */
export function gregorianToEthiopian(date: Date): EthiopianDate {
  const gregYear = date.getFullYear();
  const gregMonth = date.getMonth() + 1;
  const gregDay = date.getDate();
  
  // Calculate Julian Day Number
  const a = Math.floor((14 - gregMonth) / 12);
  const y = gregYear + 4800 - a;
  const m = gregMonth + 12 * a - 3;
  const jdn = gregDay + Math.floor((153 * m + 2) / 5) + 365 * y + 
              Math.floor(y / 4) - Math.floor(y / 100) + 
              Math.floor(y / 400) - 32045;
  
  // Ethiopian calendar epoch (JDN of Ethiopian 1/1/1)
  const ethEpoch = 1724220;
  
  // Calculate days since Ethiopian epoch
  const daysSinceEpoch = jdn - ethEpoch;
  
  // Calculate Ethiopian year (1461 days = 4 years in Ethiopian calendar)
  const ethYearCycle = Math.floor(daysSinceEpoch / 1461);
  const daysInCycle = daysSinceEpoch % 1461;
  
  // Calculate year within 4-year cycle
  const yearInCycle = Math.floor(daysInCycle / 365);
  const dayInYear = daysInCycle % 365;
  
  // Ethiopian year
  const ethYear = ethYearCycle * 4 + yearInCycle + 1;
  
  // Calculate Ethiopian month and day
  // First 12 months have 30 days each, 13th month (Pagumen) has 5 or 6 days
  const ethMonth = Math.min(Math.floor(dayInYear / 30) + 1, 13);
  const ethDay = (dayInYear % 30) + 1;
  
  // Day of week
  const dayOfWeek = (jdn + 1) % 7;
  
  return {
    year: ethYear,
    month: ethMonth,
    day: ethDay,
    monthName: ETHIOPIAN_MONTHS[ethMonth - 1] || 'Pagumen',
    dayName: ETHIOPIAN_DAYS[dayOfWeek]
  };
}

/**
 * Format Ethiopian date as string
 */
export function formatEthiopianDate(date: Date, includeDay: boolean = true): string {
  const ethDate = gregorianToEthiopian(date);
  const dayPart = includeDay ? `${ethDate.dayName}, ` : '';
  return `${dayPart}${ethDate.monthName} ${ethDate.day}, ${ethDate.year}`;
}

/**
 * Format Ethiopian time (same as Gregorian but with Ethiopian format)
 * Ethiopian time: 12-hour format starting at 6 AM/PM
 */
export function formatEthiopianTime(date: Date): string {
  let hours = date.getHours();
  const minutes = date.getMinutes();
  const seconds = date.getSeconds();
  
  // Convert to Ethiopian time (shift by 6 hours)
  let ethHours = hours - 6;
  if (ethHours < 0) ethHours += 12;
  if (ethHours >= 12) ethHours -= 12;
  if (ethHours === 0) ethHours = 12;
  
  const period = hours < 12 ? 'ጠዋት' : 'ከሰዓት'; // Morning/Afternoon in Amharic
  
  return `${ethHours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')} ${period}`;
}

/**
 * Format full Ethiopian date and time
 */
export function formatEthiopianDateTime(date: Date): string {
  return `${formatEthiopianDate(date)} ${formatEthiopianTime(date)}`;
}

/**
 * Get current Ethiopian date and time
 */
export function getCurrentEthiopianDate(): EthiopianDate {
  return gregorianToEthiopian(new Date());
}
