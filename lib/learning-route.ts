/** The four existing stations, shared by discovery, the course and lesson pages. */
export const learningStations = [
  {
    id: 'discover', first: 1, last: 4, title: 'شناخت و طراحی',
    description: 'مسیر را بشناسید، فرصت را بسنجید و مدل کسب‌وکار را طراحی کنید.',
    question: 'آیا این ایده ارزش آزمودن دارد؟',
  },
  {
    id: 'market', first: 5, last: 8, title: 'بازار و تصمیم‌های مسئولانه',
    description: 'رقابت، قراردادها، اخلاق و فروش را کنار هم ببینید.',
    question: 'برای چه کسی، با چه مسئولیتی؟',
  },
  {
    id: 'resources', first: 9, last: 12, title: 'روابط، پول و نوآوری',
    description: 'روابط و منابع مالی را مدیریت کنید و ایده را به عمل برسانید.',
    question: 'با چه منابعی به عمل برسم؟',
  },
  {
    id: 'grow', first: 13, last: 16, title: 'حفاظت، اداره و رشد',
    description: 'از دارایی‌ها محافظت کنید و برای اداره و رشد کسب‌وکار برنامه بسازید.',
    question: 'چطور ادامه بدهم و رشد کنم؟',
  },
] as const;

export function getLearningStation(chapterNumber: number) {
  const station = learningStations.find(({ first, last }) => chapterNumber >= first && chapterNumber <= last);
  if (!station) throw new RangeError(`Unknown course chapter: ${chapterNumber}`);
  return station;
}
