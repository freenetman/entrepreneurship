import { SITE_DESCRIPTION, SITE_NAME, CONTACT_EMAIL } from './site-identity';

export const publicLearningResources = [
  { path: '/#learning-path', title: 'مسیر یادگیری', description: 'فهرست ۱۶ فصل در چهار گام.' },
  { path: '/course/chapter-01', title: 'فصل اول', description: 'نقطه‌ی شروع مطالعه‌ی دوره.' },
  { path: '/workbook', title: 'دفتر تمرین', description: 'تمرین‌های تعاملی برای به‌کارگیری آموخته‌ها.' },
  { path: '/library', title: 'کتابخانه', description: 'نسخه‌های PDF، واژه‌نامه و منابع دوره.' },
  { path: '/downloads/book.pdf', title: 'دانلود کتاب', description: 'نسخه‌ی PDF کتاب جامع کارآفرینی.' },
  { path: '/downloads/workbook.pdf', title: 'دانلود دفتر تمرین', description: 'نسخه‌ی PDF تمرین‌ها و پروژه‌ها.' },
  { path: '/hamrah', title: 'همراه!', description: 'راهنمای نصب، مدیریت داده‌ها، بسته‌های شخصی و پیشرفته و پرامپت قابل کپی برای دستیار دلخواه.' },
  { path: '/downloads/hamrah-personal.zip', title: 'همراه شخصی قابل دانلود', description: 'بسته‌ی مهارت آموزشی و مشاوره‌ای همراه متن عمومی ۱۶ فصل و تمرین‌ها.' },
  { path: '/downloads/hamrah-advanced.zip', title: 'همراه پیشرفته قابل دانلود', description: 'همان دانش دوره با کارگاه مالی فرمول‌دار، پژوهش، پرونده‌ی قابل انتقال و قالب‌های اجرایی.' },
  { path: '/downloads/hamrah-resources/personal/index.md', title: 'فهرست فایل‌های همراه شخصی', description: 'دسترسی آنلاین تک‌فایل به دستورالعمل، فصل‌ها و تمرین‌ها؛ بدون نیاز به باز کردن ZIP.' },
  { path: '/downloads/hamrah-resources/advanced/index.md', title: 'فهرست فایل‌های همراه پیشرفته', description: 'فهرست عمومی ابزارها و منابع کارگاه پیشرفته؛ فقط فایل مرتبط را بخوانید.' },
  { path: '/downloads/hamrah-resources/advanced/templates/financial-model.xlsx', title: 'مدل مالی همراه پیشرفته', description: 'صفحه‌گسترده آموزشی ۲۴ ماهه با ورودی خالی، سناریو و حساسیت.' },
  { path: '/about', title: 'درباره‌ی دوره', description: 'مخاطبان، شیوه‌ی تدوین، شرایط استفاده و تماس.' },
  { path: '/contact', title: 'تماس با ما', description: CONTACT_EMAIL },
  { path: '/terms', title: 'شرایط استفاده و بازنشر', description: 'شرایط استفاده از محتوای دوره.' },
  { path: '/memorial', title: 'یادبود', description: 'یادداشت تقدیم مجموعه.' },
] as const;

export const courseResourcesTool = {
  name: 'list_course_resources',
  description: 'List the official links for this free Persian entrepreneurship course, including lessons, exercises, PDF downloads, contact and terms of use.',
};

export function courseResources(origin: string) {
  return publicLearningResources.map(({ path, title, description }) => ({
    url: new URL(path, origin).href,
    title,
    description,
  }));
}

export function courseOverview(origin: string, agentIndex = false) {
  const links = courseResources(origin).map(({ url, title, description }) => `- [${title}](${url}): ${description}`);
  const heading = agentIndex ? '> ' : '';
  return [
    `# ${SITE_NAME} | دوره‌ی جامع کارآفرینی`,
    '',
    heading + SITE_DESCRIPTION,
    '',
    agentIndex ? '## منابع اصلی' : '## مسیر یادگیری و منابع',
    '',
    ...links,
    '',
  ].join('\n');
}
