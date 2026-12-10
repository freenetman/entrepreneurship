import { homepageMarkdownResponse } from '@/lib/homepage-markdown';

export const dynamic = 'force-static';

export function GET() {
  return homepageMarkdownResponse();
}
