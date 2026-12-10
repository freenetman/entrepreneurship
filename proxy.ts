import { NextResponse, type NextRequest } from 'next/server';
import { homepageMarkdownResponse } from './lib/homepage-markdown';
import { prefersMarkdown } from './lib/markdown-accept';

export const config = { matcher: '/' };

export function proxy(request: NextRequest) {
  if (
    (request.method === 'GET' || request.method === 'HEAD') &&
    !request.headers.has('RSC') &&
    prefersMarkdown(request.headers.get('Accept'))
  ) {
    return homepageMarkdownResponse(request.method === 'HEAD');
  }

  return NextResponse.next();
}
