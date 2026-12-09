import { readFile } from 'node:fs/promises';
import { SERVICE_WORKER_BUILD_PATH } from '@/lib/offline-shared';

export const dynamic = 'force-static';

export async function GET(): Promise<Response> {
  if (process.env.NODE_ENV === 'development') return new Response(null, { status: 404 });

  // Prerender the compiled worker into Next's deployment output.
  const script = await readFile(SERVICE_WORKER_BUILD_PATH, 'utf8');
  return new Response(script, {
    headers: {
      'Content-Type': 'application/javascript; charset=utf-8',
      'Cache-Control': 'no-cache, max-age=0, must-revalidate',
    },
  });
}
