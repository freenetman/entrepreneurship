import type { Metadata } from 'next';
import { brandSocialImage } from './brand';
import { plainText } from './content-presentation';
import { getSiteOrigin, isPublicSearchSite } from './site-origin';
export { isPublicSearchSite, PUBLIC_SITE_ORIGIN } from './site-origin';
import type { ContentBlock, Worksheet } from './types';

export const SITE_NAME = 'دانشی برای ساختن';
export const SITE_DESCRIPTION = 'آموزش رایگان کارآفرینی به فارسی در ۱۶ فصل؛ همراه با مثال، ۲۸۰ تمرین تعاملی و دانلود کتاب و دفتر تمرین PDF، بدون نیاز به ثبت‌نام.';

export function searchRobots(index = true): Metadata['robots'] {
  return { index: index && isPublicSearchSite(), follow: true };
}

export function pageMetadata({ path, title, description, index = true }: {
  path: string;
  title: string;
  description: string;
  index?: boolean;
}): Metadata {
  const socialTitle = title + ' | ' + SITE_NAME;
  return {
    title,
    description,
    alternates: { canonical: path },
    robots: searchRobots(index),
    openGraph: {
      type: 'website',
      locale: 'fa_IR',
      siteName: SITE_NAME,
      url: path,
      title: socialTitle,
      description,
      images: [brandSocialImage],
    },
    twitter: {
      card: 'summary_large_image',
      title: socialTitle,
      description,
      images: [brandSocialImage],
    },
  };
}

function instructionText(blocks: ContentBlock[]): string[] {
  return blocks.flatMap(block => [
    ...(block.text ? [block.text] : []),
    ...(block.items ?? []),
    ...instructionText(block.content ?? []),
  ]);
}

/** Describe the actual exercise, including when its source omits a summary field. */
export function worksheetDescription(worksheet: Worksheet): string {
  const instructions = (worksheet.instructions ?? []).flatMap(section => [
    ...instructionText(section.content),
    ...section.subsections.flatMap(subsection => instructionText(subsection.content)),
  ]).map(plainText).find(text => text.trim().length > 15);
  const fields = worksheet.fields.flatMap(field => /^جدول\s*[0-9۰-۹٠-٩]*$/.test(plainText(field.label))
    ? (field.columns ?? []).map(column => plainText(column.label))
    : [plainText(field.label)]).filter(label => label && label !== 'ردیف').slice(0, 3);
  const detail = plainText(worksheet.description || worksheet.objective || instructions || fields.join('، '));
  const description = 'تمرین «' + plainText(worksheet.title) + '»؛ ' + detail +
    (detail ? '؛ همراه با پرسش‌ها و فرم ثبت پاسخ در دوره‌ی رایگان کارآفرینی.' : 'پرسش‌ها و فرم ثبت پاسخ برای به‌کارگیری آموخته‌های کارآفرینی.');
  const normalized = description.replace(/\s+/g, ' ').trim();
  if (normalized.length <= 180) return normalized;
  const end = normalized.lastIndexOf(' ', 176);
  return normalized.slice(0, end > 120 ? end : 176).replace(/[،؛:. ]+$/, '') + '…';
}

export function absoluteUrl(path: string): string {
  return new URL(path, getSiteOrigin()).href;
}

export function breadcrumbData(items: { name: string; path: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}
