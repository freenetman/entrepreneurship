import offer from '@/companion/advanced/offer.json';
import { CONTACT_EMAIL } from './site-identity';

export const advancedOffer = offer;
export const advancedRequestPath = '/hamrah#advanced-request';
export const advancedRequestAddress = CONTACT_EMAIL;
export const advancedRequestLabel = offer.requestLabel;
const fa = (value: number) => String(value).replace(/[0-9]/g, digit => '۰۱۲۳۴۵۶۷۸۹'[Number(digit)]);
export const advancedPackageLine = `${fa(offer.fileCount)} فایل | ${fa(offer.chapters)} فصل و ${fa(offer.exercises)} تمرین | کارگاه اجرایی نسخه‌ی ${fa(offer.version)}`;
export const advancedRequestSubject = offer.subject;
export const advancedRequestBody = [
  'سلام،',
  'دوست دارم از ' + offer.title + ' برای ایده یا کسب‌وکارم استفاده کنم. ممنون می‌شوم آخرین نسخه را برایم بفرستید.',
  '',
  offer.introductionHint,
  '…',
  '',
  'ممنون و به امید آشنایی بیشتر!',
].join('\n');
export const advancedRequestText = 'گیرنده: ' + CONTACT_EMAIL + '\nموضوع: ' + advancedRequestSubject + '\n\n' + advancedRequestBody;
export const advancedRequestHref = 'mailto:' + CONTACT_EMAIL + '?subject=' + encodeURIComponent(advancedRequestSubject) + '&body=' + encodeURIComponent(advancedRequestBody.replace(/\n/g, '\r\n'));
