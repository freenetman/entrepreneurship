import type { ContentBlock, Reference, Section } from './types';
import { plainText, publicSourceNote } from './content-presentation';
import references from '../content/references.json';

const fa = (value: number | string) => String(value).replace(/\d/g, digit => '۰۱۲۳۴۵۶۷۸۹'[Number(digit)]);

/** Adapt print-production instructions at the web boundary; source files stay intact. */
function publicGuideText(text: string): string {
  if (text.startsWith('سه فایل هم‌نسخه نقش‌های مکمل دارند:')) {
    return 'کتاب برای یادگیری و توضیح است؛ دفتر تمرین برای اجرا و ساخت پرونده‌ی تصمیم. منابع و واژه‌نامه نیز در کتابخانه‌ی سایت در دسترس‌اند.';
  }
  if (text.startsWith('برای اجرای هر فصل، از دفتر تمرین جامع هم‌نسخه استفاده کنید. شناسه‌های W')) {
    return 'برای اجرای هر فصل، از تمرین‌ها و پروژه‌ی همان فصل استفاده کنید. پس از فصل‌های هشتم و شانزدهم، مرورهای تلفیقی را انجام دهید. منابع و واژه‌نامه در کتابخانه در دسترس‌اند.';
  }
  if (text.startsWith('شناسه‌های W شماره فصل و برگه را نشان می‌دهند؛')) {
    return 'تمرین‌ها با شماره‌ی فصل و تمرین مشخص شده‌اند؛ پروژه‌ها خروجی عملی هر فصل‌اند و مرورهای تلفیقی، تصمیم‌های چند فصل را به هم وصل می‌کنند. برای هر پرونده نام، نسخه، تاریخ، مسئول و تاریخ مرور بنویسید.';
  }
  if (text.startsWith('این فهرست مشترک از منابع ثبت‌شده')) {
    return 'این فهرست از منابع آموزشی و منابع اولیه‌ی مکمل تشکیل شده است. وجود یک منبع در فهرست به معنی بازخوانی کامل آن در این ویرایش نیست؛ دامنه‌ی استفاده و محدودیت هر منبع را در توضیحات آن بخوانید. قواعد حقوقی، مالیاتی، حمایتی و داده‌های بازار برای اجرای واقعی باید متناسب با کشور، صنعت و تاریخ تصمیم بررسی شوند.';
  }
  if (text.startsWith('قاعده ممیزی: «مطالعه‌شده»')) {
    return 'درباره‌ی منابع: «مطالعه‌شده» به معنی مطالعه‌ی بخش مرتبط با ادعای مورد استفاده است، نه لزوماً خواندن کامل هر کتاب یا استاندارد. هنگام استفاده از منابع، قلمرو کشور، وضعیت پیش‌نویس و تاریخ بازنگری آن‌ها را در نظر بگیرید.';
  }
  if (text.startsWith('تمام ۲۸۰ برگه حفظ شده‌اند.')) {
    return 'تمرین‌های «ضروری» برای ساخت خروجی و تصمیم اصلی هر فصل‌اند؛ تمرین‌های «تکمیلی» به تحلیل عمیق‌تر کمک می‌کنند؛ تمرین‌های «اختیاری» را زمانی انجام دهید که با مسئله، صنعت یا مدل کسب‌وکار شما ارتباط دارند.';
  }
  return publicSourceNote(text, references as Reference[])
    .replace(/کارآفرینی فارسی/g, 'کارآفرینی')
    .replace('این مجموعه برای مخاطب فارسی‌زبان تدوین شده و به نظام اداری یا برنامه حمایتی یک کشور وابسته نیست.', 'این مجموعه به نظام اداری یا برنامه‌ی حمایتی یک کشور وابسته نیست.')
    .replace('هیچ داده روز یا عدد کشوری از این منبع وارد هسته نشده است.', 'این مجموعه از این منبع داده‌ی روز یا عدد کشوری نقل نمی‌کند.')
    .replace(/\s*CASE-01\b/g, '')
    .replace(/نمودار D(\d{2})\s*[—–-]\s*/g, (_, number: string) => `نمودار ${fa(Number(number))}: `)
    .replace(/^پیوست [ABC]\s*[—–-]\s*/, 'پیوست: ')
    .replace(/هسته \(Core\)|«هسته»/g, '«ضروری»')
    .replace(/معیارهای هسته/g, 'معیارهای ضروری')
    .replace(/^راهنمای مسیر تمرین: هسته،/, 'راهنمای مسیر تمرین: ضروری،')
    .replace(/^نشانی چاپی:$/, 'نشانی منبع:');
}

export function sourceGuideTitle(title: string): string {
  return plainText(publicGuideText(title).replace(/^(?:P\d{2}|D\d{2}|I-\d{2})\s*(?:[—–]\s*)?/, ''));
}

function isPrintContentsTable(block: ContentBlock): boolean {
  return block.type === 'table' && !block.headers?.length && (block.rows?.length ?? 0) >= 16
    && block.rows!.every(row => row.length === 2 && /^[۰-۹0-9]+$/.test(row[1]));
}

function publicGuideBlocks(blocks: ContentBlock[]): ContentBlock[] {
  return blocks.flatMap(block => {
    if (isPrintContentsTable(block) || (block.type === 'paragraph' && /ویرایش متن در Word|به‌روزرسانی فیلد/.test(block.text ?? ''))) return [];

    // The print routing table uses bare worksheet codes; retain its actual routes
    // while letting ReferenceText render the existing descriptive exercise links.
    if (block.type === 'table' && block.headers?.[1] === 'شناسه‌های هسته') {
      return [{
        ...block,
        headers: ['فصل', 'تمرین‌های ضروری', 'تمرین‌های تکمیلی', 'تمرین‌های اختیاری'],
        rows: (block.rows ?? []).filter(row => /^فصل \d+$/.test(row[0])).map(row => {
          const chapter = row[0].match(/\d+/)![0].padStart(2, '0');
          return [`فصل ${fa(Number(chapter))}`, ...row.slice(1).map(cell => cell.replace(/\b\d{2}\b/g, sequence => `W-${chapter}-${sequence}`))];
        }),
      }];
    }

    return [{
      ...block,
      ...(block.text !== undefined && { text: publicGuideText(block.text) }),
      ...(block.label !== undefined && { label: publicGuideText(block.label) }),
      ...(block.alt !== undefined && { alt: publicGuideText(block.alt) }),
      ...(block.items && { items: block.items.map(publicGuideText) }),
      ...(block.headers && { headers: block.headers.map(publicGuideText) }),
      ...(block.rows && { rows: block.rows.map(row => row.map(publicGuideText)) }),
      ...(block.content && { content: publicGuideBlocks(block.content) }),
    }];
  });
}

export function prepareSourceGuide(sections: Section[]): Section[] {
  return sections
    // The live chapter navigation and complete glossary already serve these roles.
    // All 107 legacy glossary definitions are preserved in content/glossary.json.
    .filter(section => !['فهرست فصل‌ها و بخش‌ها', 'واژه‌نامه مشترک دوره'].includes(section.title))
    .map(section => ({
      ...section,
      title: sourceGuideTitle(section.title),
      content: publicGuideBlocks(section.content),
      subsections: section.subsections.map(subsection => ({
        ...subsection,
        title: sourceGuideTitle(subsection.title),
        content: publicGuideBlocks(subsection.content),
      })),
    }));
}
