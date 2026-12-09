import { getSiteOrigin } from '@/lib/site-origin';
import { measurementId } from '@/lib/analytics-policy';

// Runtime environment configuration; never included in the static offline package.
export const dynamic = 'force-dynamic';

export function GET() {
  const id = measurementId(process.env.GA_MEASUREMENT_ID, getSiteOrigin());
  return Response.json({ measurementId: id }, {
    headers: { 'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex' },
  });
}
