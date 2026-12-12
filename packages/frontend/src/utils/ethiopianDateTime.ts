/**
 * Ethiopian Date & Time Utilities with Full Amharic Support
 * Converts Gregorian dates to Ethiopian calendar with Amharic formatting
 * Uses East Africa Time (EAT) - UTC+3 timezone
 */

export interface EthiopianDateTime {
  year: number;
  month: number;
  day: number;
  monthNameAmharic: string;
  monthNameEnglish: string;
  dayNameAmharic: string;
  dayNameEnglish: string;
  timeAmharic: string;
  timeEnglish: string;
  periodAmharic: string;
  periodEnglish: string;
}

// Ethiopian months in Amharic and English
const ETHIOPIAN_MONTHS_AMHARIC = [
  'መስከረም', 'ጥቅምት', 'ኅዳር', 'ታኅሣሥ', 'ጥር', 'የካቲት',
  'መጋቢት', 'ሚያዝያ', 'ግንቦት', 'ሰኔ', 'ሐምሌ', 'ነሐሴ', 'ጳጉሜን'
];

const ETHIOPIAN_MONTHS_ENGLISH = [
  'Meskerem', 'Tikimt', 'Hidar', 'Tahsas', 'Tir', 'Yekatit',
  'Megabit', 'Miazia', 'Ginbot', 'Sene', 'Hamle', 'Nehase', 'Pagumen'
];

// Ethiopian days in Amharic and English
const ETHIOPIAN_DAYS_AMHARIC = [
  'እሁድ', 'ሰኞ', 'ማክሰኞ', 'ረቡዕ', 'ሐሙስ', 'ዓርብ', 'ቅዳሜ'
];

const ETHIOPIAN_DAYS_ENGLISH = [
  'Ehud', 'Segno', 'Maksegno', 'Erob', 'Hamus', 'Arb', 'Kidame'
];

/**
 * Convert UTC/local date to Ethiopian timezone (EAT - UTC+3)
 * Ethiopia uses East Africa Time year-round (no DST)
 */
function toEthiopianTimeZone(date: Date): Date {
  // Get the UTC time in milliseconds
  const utcTime = date.getTime();
  
  // East Africa Time is UTC+3 (3 hours = 10800000 milliseconds)
  const eatOffset = 3 * 60 * 60 * 1000;
  
  // Create a new date in Ethiopian timezone
  return new Date(utcTime + eatOffset);
}

/**
 * Convert Gregorian date to Ethiopian date
 * Input date will be converted to Ethiopian timezone first
 */
export function gregorianToEthiopian(date: Date): EthiopianDateTime {
  // Convert to Ethiopian timezone (EAT - UTC+3)
  const eatDate = toEthiopianTimeZone(date);
  
  const gregYear = eatDate.getUTCFullYear();
  const gregMonth = eatDate.getUTCMonth() + 1;
  const gregDay = eatDate.getUTCDate();
  
  // Calculate Julian Day Number
  const a = Math.floor((14 - gregMonth) / 12);
  const y = gregYear + 4800 - a;
  const m = gregMonth + 12 * a - 3;
  const jdn = gregDay + Math.floor((153 * m + 2) / 5) + 365 * y + 
              Math.floor(y / 4) - Math.floor(y / 100) + 
              Math.floor(y / 400) - 32045;
  
  // Ethiopian calendar epoch
  const ethEpoch = 1724220;
  const daysSinceEpoch = jdn - ethEpoch;
  
  // Calculate Ethiopian year
  const ethYearCycle = Math.floor(daysSinceEpoch / 1461);
  const daysInCycle = daysSinceEpoch % 1461;
  const yearInCycle = Math.floor(daysInCycle / 365);
  const dayInYear = daysInCycle % 365;
  
  const ethYear = ethYearCycle * 4 + yearInCycle + 1;
  const ethMonth = Math.min(Math.floor(dayInYear / 30) + 1, 13);
  const ethDay = (dayInYear % 30) + 1;
  
  // Day of week
  const dayOfWeek = (jdn + 1) % 7;
  
  // Time formatting - use Ethiopian timezone (UTC time from eatDate)
  let hours = eatDate.getUTCHours();
  const minutes = eatDate.getUTCMinutes();
  const seconds = eatDate.getUTCSeconds();
  
  // Ethiopian time (12-hour format)
  const isAfternoon = hours >= 12;
  const displayHours = hours % 12 || 12;
  
  // Period in Amharic
  const periodAmharic = isAfternoon ? 'ማታ' : 'ጠዋት';
  const periodEnglish = isAfternoon ? 'PM' : 'AM';
  
  // Format time
  const timeEnglish = `${displayHours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  const timeAmharic = timeEnglish; // Keep digits as Arabic numerals for readability
  
  return {
    year: ethYear,
    month: ethMonth,
    day: ethDay,
    monthNameAmharic: ETHIOPIAN_MONTHS_AMHARIC[ethMonth - 1] || 'ጳጉሜን',
    monthNameEnglish: ETHIOPIAN_MONTHS_ENGLISH[ethMonth - 1] || 'Pagumen',
    dayNameAmharic: ETHIOPIAN_DAYS_AMHARIC[dayOfWeek],
    dayNameEnglish: ETHIOPIAN_DAYS_ENGLISH[dayOfWeek],
    timeAmharic,
    timeEnglish,
    periodAmharic,
    periodEnglish
  };
}

/**
 * Format Ethiopian date in Amharic (like dashboard)
 */
export function formatEthiopianDateAmharic(date: Date): string {
  const eth = gregorianToEthiopian(date);
  return `ዕለተ : ${eth.dayNameAmharic}, ${eth.monthNameAmharic} ${eth.day}, ${eth.year}`;
}

/**
 * Format Ethiopian time in Amharic (like dashboard)
 */
export function formatEthiopianTimeAmharic(date: Date): string {
  const eth = gregorianToEthiopian(date);
  return `${eth.timeAmharic} ${eth.periodAmharic}`;
}

/**
 * Get formatted order date/time for display in Ethiopian timezone
 */
export function getOrderDateTime(timestamp: string | Date): {
  time: string;
  date: string;
  fullDateTime: string;
} {
  const date = typeof timestamp === 'string' ? new Date(timestamp) : timestamp;
  const eth = gregorianToEthiopian(date);
  
  return {
    time: `${eth.timeAmharic} ${eth.periodAmharic}`,
    date: `ዕለተ : ${eth.dayNameAmharic}, ${eth.monthNameAmharic} ${eth.day}, ${eth.year}`,
    fullDateTime: `${eth.timeAmharic} ${eth.periodAmharic} - ${eth.dayNameAmharic}, ${eth.monthNameAmharic} ${eth.day}, ${eth.year}`
  };
}
