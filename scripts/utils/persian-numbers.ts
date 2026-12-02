const persianToArabicMap: Record<string, string> = {
  '۰': '0', '۱': '1', '۲': '2', '۳': '3', '۴': '4',
  '۵': '5', '۶': '6', '۷': '7', '۸': '8', '۹': '9',
};

const arabicToPersianMap: Record<string, string> = {
  '0': '۰', '1': '۱', '2': '۲', '3': '۳', '4': '۴',
  '5': '۵', '6': '۶', '7': '۷', '8': '۸', '9': '۹',
};

export function persianToWestern(str: string): string {
  return str.replace(/[۰-۹]/g, (d) => persianToArabicMap[d] ?? d);
}

export function westernToPersian(num: number | string): string {
  return String(num).replace(/[0-9]/g, (d) => arabicToPersianMap[d] ?? d);
}

const PERSIAN_ORDINALS: Record<string, number> = {
  'اول': 1, 'دوم': 2, 'سوم': 3, 'چهارم': 4, 'پنجم': 5,
  'ششم': 6, 'هفتم': 7, 'هشتم': 8, 'نهم': 9, 'دهم': 10,
  'یازدهم': 11, 'دوازدهم': 12, 'سیزدهم': 13, 'چهاردهم': 14,
  'پانزدهم': 15, 'شانزدهم': 16,
};

export function persianOrdinalToNumber(word: string): number | null {
  return PERSIAN_ORDINALS[word.trim()] ?? null;
}

export function chapterNumberFromTitle(title: string): number | null {
  // Match "فصل اول:" or "فصل ۱:" or "فصل 1:"
  const ordinalMatch = title.match(/فصل\s+(\S+)/);
  if (!ordinalMatch) return null;
  const word = ordinalMatch[1];
  const fromOrdinal = persianOrdinalToNumber(word);
  if (fromOrdinal !== null) return fromOrdinal;
  const numeric = parseInt(persianToWestern(word), 10);
  return isNaN(numeric) ? null : numeric;
}
