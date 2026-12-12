/**
 * Ethiopian Date & Time Utilities with Full Amharic Support
 * Converts Gregorian dates to Ethiopian calendar with Amharic formatting
 * MATCHES DASHBOARD IMPLEMENTATION EXACTLY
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
 * Convert to Ethiopian Time (DASHBOARD IMPLEMENTATION)
 * Ethiopian time starts at 6 AM (international)
 * 6 AM = 0:00 (12:00 AM Ethiopian)
 * 12 PM = 6:00 (6:00 AM Ethiopian)
 * 6 PM = 12:00 (12:00 PM Ethiopian)
 * 12 AM = 18:00 (6:00 PM Ethiopian)
 */
function convertToEthiopianTime(date: Date): { time: string; period: string } {
  let hours = date.getHours();
  const minutes = date.getMinutes();
  const seconds = date.getSeconds();

  // Ethiopian time shift by 6 hours back
  hours = (hours + 18) % 24; // Shift by 6 hours back (24 - 6 = 18)
  
  // Determine day/night in Ethiopian context
  const period = hours >= 12 ? 'ማታ' : 'ሰዓት'; // ማታ = night (PM), ሰዓት = hour/time (AM)
  
  // Convert to 12-hour format
  const displayHours = hours === 0 ? 12 : hours > 12 ? hours - 12 : hours;
  
  // Format with leading zeros
  const formattedHours = displayHours.toString().padStart(2, '0');
  const formattedMinutes = minutes.toString().padStart(2, '0');
  const formattedSeconds = seconds.toString().padStart(2, '0');
  
  return {
    time: `${formattedHours}:${formattedMinutes}:${formattedSeconds}`,
    period
  };
}

/**
 * Convert to Ethiopian Date (DASHBOARD IMPLEMENTATION)
 */
function convertToEthiopianDate(date: Date): {
  year: number;
  month: number;
  day: number;
  weekday: string;
  monthName: string;
  formatted: string;
} {
  const gregorianYear = date.getFullYear();
  const gregorianMonth = date.getMonth() + 1;
  const gregorianDay = date.getDate();

  let ethYear = gregorianYear - 7;
  let ethMonth: number;
  let ethDay: number;

  // Simplified conversion algorithm
  // Ethiopian New Year is around September 11 (or 12 in leap years)
  if (gregorianMonth < 9 || (gregorianMonth === 9 && gregorianDay < 11)) {
    ethYear -= 1;
  }

  // Approximate day of Ethiopian year
  const startOfEthYear = new Date(gregorianYear, 8, 11); // Sept 11
  if (date < startOfEthYear) {
    startOfEthYear.setFullYear(gregorianYear - 1);
  }

  const dayOfEthYear = Math.floor((date.getTime() - startOfEthYear.getTime()) / (1000 * 60 * 60 * 24)) + 1;

  // Each Ethiopian month has 30 days, except Pagumen (13th month) with 5-6 days
  ethMonth = Math.min(Math.floor((dayOfEthYear - 1) / 30) + 1, 13);
  ethDay = ((dayOfEthYear - 1) % 30) + 1;

  // Handle 13th month (Pagumen)
  if (ethMonth === 13) {
    const maxPagumenDays = (ethYear % 4 === 3) ? 6 : 5;
    if (ethDay > maxPagumenDays) {
      ethMonth = 1;
      ethDay = ethDay - maxPagumenDays;
      ethYear += 1;
    }
  }

  const weekday = ETHIOPIAN_DAYS_AMHARIC[date.getDay()];
  const monthName = ETHIOPIAN_MONTHS_AMHARIC[ethMonth - 1];

  return {
    year: ethYear,
    month: ethMonth,
    day: ethDay,
    weekday,
    monthName,
    formatted: `ዕለተ : ${weekday}, ${monthName} ${ethDay}, ${ethYear}`
  };
}

/**
 * Convert Gregorian date to Ethiopian date/time
 * MATCHES DASHBOARD EXACTLY
 */
export function gregorianToEthiopian(date: Date): EthiopianDateTime {
  const timeResult = convertToEthiopianTime(date);
  const dateResult = convertToEthiopianDate(date);
  
  return {
    year: dateResult.year,
    month: dateResult.month,
    day: dateResult.day,
    monthNameAmharic: dateResult.monthName,
    monthNameEnglish: ETHIOPIAN_MONTHS_ENGLISH[dateResult.month - 1],
    dayNameAmharic: dateResult.weekday,
    dayNameEnglish: ETHIOPIAN_DAYS_ENGLISH[date.getDay()],
    timeAmharic: timeResult.time,
    timeEnglish: timeResult.time,
    periodAmharic: timeResult.period,
    periodEnglish: timeResult.period === 'ማታ' ? 'PM' : 'AM'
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
  return `${eth.timeAmharic}${eth.periodAmharic}`;
}

/**
 * Get formatted order date/time for display (MATCHES DASHBOARD)
 */
export function getOrderDateTime(timestamp: string | Date): {
  time: string;
  date: string;
  fullDateTime: string;
} {
  const date = typeof timestamp === 'string' ? new Date(timestamp) : timestamp;
  const eth = gregorianToEthiopian(date);
  
  return {
    time: `${eth.timeAmharic}${eth.periodAmharic}`,
    date: `ዕለተ : ${eth.dayNameAmharic}, ${eth.monthNameAmharic} ${eth.day}, ${eth.year}`,
    fullDateTime: `${eth.timeAmharic}${eth.periodAmharic} - ${eth.dayNameAmharic}, ${eth.monthNameAmharic} ${eth.day}, ${eth.year}`
  };
}
