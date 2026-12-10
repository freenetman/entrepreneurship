// The hosting adapter may omit next.config redirects. Keep this exact legacy
// URL a real server route; its child chapter routes remain unchanged.
export const dynamic = 'force-dynamic';

export function GET(request: Request): Response {
  // A relative Location keeps DEV and production isolated, never trusting
  // forwarded host headers or a destination supplied in the query.
  const query = new URL(request.url).search;
  return new Response(null, {
    status: 308,
    headers: {
      Location: '/' + query,
      'Cache-Control': 'no-store',
    },
  });
}

export const HEAD = GET;
