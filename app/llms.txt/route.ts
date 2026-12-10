import { courseOverview } from '@/lib/agent-resources';
import { getSiteOrigin } from '@/lib/site-origin';

export const dynamic = 'force-static';

export function GET() {
  return new Response(courseOverview(getSiteOrigin(), true), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Content-Language': 'fa' },
  });
}
