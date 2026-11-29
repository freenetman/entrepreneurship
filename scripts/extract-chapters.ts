import { convertImage } from './utils/images';
import mammoth from 'mammoth';
import { parse, HTMLElement } from 'node-html-parser';
import { writeFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import type { Chapter, LearningObjective, GlossaryTerm, Reference } from '../lib/types.js';
import { chapterSlug } from './utils/slug.js';
import { chapterNumberFromTitle } from './utils/persian-numbers.js';
import { parseChapterHTML } from './utils/html-parser.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');

const CHAPTER_TITLES: Record<number, string> = {
  1: 'فصل اول: کارآفرینی واقعاً چیست و آیا برای من مناسب است؟',
  2: 'فصل دوم: ایده‌ام واقعاً یک فرصت است؟',
  3: 'فصل سوم: این فرصت واقعاً شدنی است؟',
  4: 'فصل چهارم: کسب‌وکار چگونه واقعاً کار می‌کند؟',
  5: 'فصل پنجم: در چه زمینی بازی می‌کنید؟',
  6: 'فصل ششم: پیش از امضا و ثبت، چه چیزی باید روشن باشد؟',
  7: 'فصل هفتم: وقتی کار درست هزینه دارد، چگونه تصمیم بگیریم؟',
  8: 'فصل هشتم: بازاریابی و فروش آزمون‌پذیر؛ چگونه انتخاب بازار را به تعهد قابل‌تحویل تبدیل کنیم؟',
  9: 'فصل نهم: شبکه‌سازی را چگونه به سرمایه رابطه‌ای تبدیل کنیم؟',
  10: 'فصل دهم: پول کسب‌وکار را چگونه بفهمیم و مدیریت کنیم؟',
  11: 'فصل یازدهم: پول را از کجا بیاوریم و کدام منبع مالی واقعاً به کسب‌وکار ما می‌خورد؟',
  12: 'فصل دوازدهم: چطور نوآوری را از ایده به نتیجه قابل استفاده تبدیل کنیم؟',
  13: 'فصل سیزدهم: چه چیزی از کسب‌وکار من باید محافظت شود و چگونه؟',
  14: 'فصل چهاردهم: اداره تکرارپذیر کسب‌وکار؛ چگونه وابستگی خطرناک به افراد را کم کنیم؟',
  15: 'فصل پانزدهم: رشد پایدار و تاب‌آور؛ چه چیزی، چرا و با چه ظرفیتی؟',
  16: 'فصل شانزدهم: برنامه کسب‌وکار؛ چگونه همه تصمیم‌ها را در یک منطق واحد جمع کنیم؟',
};

const CHAPTER_DESCRIPTIONS: Record<number, string> = {
  1: 'درک واقعی کارآفرینی، بررسی ویژگی‌های کارآفرین موفق و ارزیابی تناسب شخصی با این مسیر',
  2: 'تبدیل ایده به فرصت واقعی از طریق تحلیل بازار، نیاز مشتری و ارزیابی پتانسیل تجاری',
  3: 'سنجش امکان‌پذیری فرصت از نظر فنی، مالی، بازار و عملیاتی پیش از سرمایه‌گذاری',
  4: 'آشنایی با مدل کسب‌وکار، چرخه درآمد، هزینه‌ها و نحوه ایجاد ارزش پایدار',
  5: 'تحلیل محیط رقابتی، شناسایی بازیگران کلیدی و انتخاب جایگاه استراتژیک',
  6: 'آشنایی با الزامات حقوقی، قراردادها و ساختارهای مالکیت پیش از ثبت رسمی',
  7: 'تصمیم‌گیری اخلاقی، بررسی اثر تصمیم بر ذی‌نفعان و طراحی کنترل‌های عملیاتی',
  8: 'طراحی استراتژی بازاریابی آزمون‌پذیر، تعریف بازار هدف و ایجاد تعهدات قابل سنجش',
  9: 'ایجاد و مدیریت شبکه ارتباطی موثر به عنوان سرمایه رابطه‌ای کسب‌وکار',
  10: 'مدیریت مالی کسب‌وکار: درک صورت‌های مالی، جریان نقدی و تصمیم‌گیری مالی',
  11: 'آشنایی با منابع تامین مالی: وام، سرمایه‌گذار، کرادفاندینگ و انتخاب مناسب‌ترین گزینه',
  12: 'مدیریت نوآوری: از ایده تا محصول قابل استفاده از طریق فرآیند ساختارمند',
  13: 'حمایت از دارایی‌های فکری: برند، اختراع، اسرار تجاری و مدیریت ریسک',
  14: 'ایجاد فرآیندهای تکرارپذیر برای کاهش وابستگی به افراد کلیدی و پایداری عملیاتی',
  15: 'استراتژی رشد پایدار: تعیین چه چیزی را، چرا و با چه ظرفیتی رشد دهیم',
  16: 'تدوین برنامه کسب‌وکار جامع که همه تصمیم‌ها را در یک منطق واحد یکپارچه می‌کند',
};

function cleanText(text: string): string {
  return text.replace(/ /g, ' ').replace(/\s+/g, ' ').trim();
}

export async function extractChaptersFromBook(bookPath: string): Promise<{ chapters: Chapter[]; titlePageContent: string }> {
  console.log(`\n📖 Extracting chapters from: ${bookPath}`);

  const result = await mammoth.convertToHtml(
    { path: bookPath },
    {
      styleMap: [
        "p[style-name='Heading 1'] => h1:fresh",
        "p[style-name='Heading 2'] => h2:fresh",
        "p[style-name='Heading 3'] => h3:fresh",
        "p[style-name='Heading 4'] => h4:fresh",
        "p[style-name='heading 1'] => h1:fresh",
        "p[style-name='heading 2'] => h2:fresh",
        "p[style-name='heading 3'] => h3:fresh",
        "p[style-name='Heading1'] => h1:fresh",
        "p[style-name='Heading2'] => h2:fresh",
        "p[style-name='Heading3'] => h3:fresh",
      ],
      convertImage,
    }
  );

  if (result.messages.length > 0) {
    console.log(`  ⚠️  ${result.messages.length} mammoth warnings`);
  }

  const html = result.value;
  const root = parse(html);
  const allNodes = root.childNodes;

  // Split by H1 tags to get chapter sections
  const chapterBlocks: { h1Text: string; nodes: string[] }[] = [];
  let currentBlock: { h1Text: string; nodes: string[] } | null = null;
  let titlePageContent = '';
  const preamble: string[] = [];

  for (const node of allNodes) {
    if (!(node instanceof HTMLElement)) continue;
    const tag = node.tagName?.toLowerCase();

    if (tag === 'h1') {
      const text = cleanText(node.text);
      if (currentBlock) chapterBlocks.push(currentBlock);

      // Check if this is a chapter heading
      const chNum = chapterNumberFromTitle(text);
      if (chNum !== null || text.includes('فصل')) {
        currentBlock = { h1Text: text, nodes: [] };
      } else {
        // Likely title page content
        if (!titlePageContent) titlePageContent = text;
        currentBlock = { h1Text: text, nodes: [] };
      }
    } else if (currentBlock) {
      currentBlock.nodes.push(node.outerHTML);
    } else {
      preamble.push(node.outerHTML);
      // Before first H1 — title page area
      if (node instanceof HTMLElement && cleanText(node.text)) {
        if (!titlePageContent) titlePageContent = cleanText(node.text).substring(0, 200);
      }
    }
  }
  if (currentBlock) chapterBlocks.push(currentBlock);

  console.log(`  Found ${chapterBlocks.length} H1 blocks`);
  console.log(`  Title page content: "${titlePageContent.substring(0, 100)}..."`);

  const chapters: Chapter[] = [];

  for (let i = 0; i < 16; i++) {
    const chapterId = i + 1;
    const slug = chapterSlug(chapterId);

    // Find the chapter block matching this chapter number
    let matchingBlock = chapterBlocks.find((b) => {
      const num = chapterNumberFromTitle(b.h1Text);
      return num === chapterId;
    });

    if (!matchingBlock) {
      console.warn(`  ⚠️  Chapter ${chapterId} not found by ordinal, trying index ${i}`);
      // Fall back to position-based matching (skip preamble blocks)
      const chapterOnlyBlocks = chapterBlocks.filter((b) => chapterNumberFromTitle(b.h1Text) !== null);
      matchingBlock = chapterOnlyBlocks[i];
    }

    if (!matchingBlock) throw new Error(`Missing chapter ${chapterId} in source document`);

    const bodyHTML = matchingBlock.nodes.join('\n');

    // Read the actual objective section, including paragraphs used by the DOCX.
    const sections = parseChapterHTML(bodyHTML, chapterId);
    const objectiveSection = sections.find(s => s.title.includes('اهداف یادگیری'));
    const objectives: LearningObjective[] = (objectiveSection?.content ?? []).flatMap(b =>
      b.items ? b.items.map(text => ({ text })) : b.text ? [{ text: b.text }] : []);
    const glossaryTerms: GlossaryTerm[] = [];

    const chapter: Chapter = {
      id: chapterId,
      slug,
      title: matchingBlock.h1Text,
      description: CHAPTER_DESCRIPTIONS[chapterId],
      learningObjectives: objectives,
      sections: sections.map((s) => ({
        id: s.id,
        title: s.title,
        content: s.content,
        subsections: s.subsections,
      })),
      worksheets: [], // filled by extract-worksheets step
      glossaryTerms,
      references: [],
      estimatedReadMinutes: Math.max(10, Math.ceil(bodyHTML.length / 1500)),
      prevChapterSlug: chapterId > 1 ? chapterSlug(chapterId - 1) : undefined,
      nextChapterSlug: chapterId < 16 ? chapterSlug(chapterId + 1) : undefined,
    };

    chapters.push(chapter);
    console.log(`  ✅ Chapter ${chapterId}: ${sections.length} sections, ~${chapter.estimatedReadMinutes} min read`);
  }

  // Shared glossary and bibliography are real H1 blocks after the chapters.
  const glossaryBlock = chapterBlocks.find(b => b.h1Text === 'واژه‌نامه مشترک دوره');
  if (glossaryBlock) {
    for (const row of parse(glossaryBlock.nodes.join('')).querySelectorAll('tr').slice(1)) {
      const cells = row.querySelectorAll('td,th').map(c => cleanText(c.structuredText));
      const chapterId = Number(cells[2]?.match(/\d+/)?.[0]);
      if (cells[0] && cells[1] && chapterId >= 1 && chapterId <= 16) {
        chapters[chapterId - 1].glossaryTerms.push({ term: cells[0], definition: cells[1], chapterId });
      }
    }
  }
  const refs = chapterBlocks.find(b => b.h1Text === 'فهرست منابع مشترک');
  if (refs) {
    let current: Reference | undefined;
    for (const node of parse(refs.nodes.join('')).childNodes) {
      if (!(node instanceof HTMLElement)) continue;
      const text = cleanText(node.structuredText);
      const match = /^\[\s*(S\d+)\s*\]\s*(.+)/.exec(text);
      if (match) {
        current = { id: match[1], title: match[2], type: 'book', chapterId: 16 };
        chapters[15].references.push(current);
      } else if (current && /^https?:\/\//.test(text)) current.url = text;
      else if (current && text) current.author = [current.author, text].filter(Boolean).join(' — ');
    }
  }
  const appendixBlocks = chapterBlocks.filter(b => chapterNumberFromTitle(b.h1Text) === null);
  const bookGuide = parseChapterHTML('<h2>راهنمای کتاب</h2>' + preamble.join('') + appendixBlocks.map(b => '<h2>' + b.h1Text + '</h2>' + b.nodes.join('')).join(''), 0)
    .map(section => ({
      ...section,
      content: section.content.filter(block => !/نسخه جامع\\s*[۰-۹0-9]+(?:[.٫][۰-۹0-9]+)?/.test([block.label ?? '', block.text ?? ''].join(' '))),
      subsections: section.subsections.map(sub => ({
        ...sub,
        content: sub.content.filter(block => !/نسخه جامع\\s*[۰-۹0-9]+(?:[.٫][۰-۹0-9]+)?/.test([block.label ?? '', block.text ?? ''].join(' '))),
      })),
    }));
  writeFileSync(join(ROOT, 'content/book-guide.json'), JSON.stringify(bookGuide, null, 2));
  return { chapters, titlePageContent };
}
