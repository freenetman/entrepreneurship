import { getAllChapterMetas } from '@/lib/content';
import { learningStations } from '@/lib/learning-route';
import { getChapterSeo } from '@/lib/seo-copy';
import { courseOverview } from '@/lib/agent-resources';
import { AGENT_LINKS, CONTENT_SIGNAL } from '@/lib/site-identity';
import { getSiteOrigin } from '@/lib/site-origin';

export function homepageMarkdownResponse(head = false) {
  const origin = getSiteOrigin();
  const chapters = getAllChapterMetas();
  const timeline = learningStations.flatMap(({ title, description, first, last }) => [
    `### ${title}`,
    '',
    description,
    '',
    ...chapters.slice(first - 1, last).map(chapter => {
      const { title, description } = getChapterSeo(chapter);
      return `- [${title}](${origin}/course/${chapter.slug}): ${description}`;
    }),
    '',
  ]);
  const markdown = [courseOverview(origin), '## فصل‌های دوره', '', ...timeline].join('\n');
  return new Response(head ? null : markdown, {
    headers: {
      'Content-Type': 'text/markdown; charset=utf-8',
      'Content-Language': 'fa',
      'Content-Signal': CONTENT_SIGNAL,
      Link: AGENT_LINKS + `, <${origin}/>; rel="canonical"`,
      Vary: 'Accept',
      'Cache-Control': 'private, no-store',
    },
  });
}
