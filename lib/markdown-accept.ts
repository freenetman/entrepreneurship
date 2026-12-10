// Markdown is opt-in. Prefer the normal browser representation when it has a
// higher quality. An explicit media range overrides a generic wildcard.
export function prefersMarkdown(accept: string | null): boolean {
  const qualities = new Map<string, number>();
  for (const range of accept?.split(',') ?? []) {
    const [type, ...parameters] = range.trim().toLowerCase().split(';');
    const quality = parameters.map(parameter => parameter.trim()).find(parameter => /^q\s*=/.test(parameter));
    const value = quality === undefined ? 1 : Number(quality.split('=')[1]?.trim());
    if (Number.isFinite(value) && value >= 0 && value <= 1) {
      const mediaType = type.trim();
      qualities.set(mediaType, Math.max(value, qualities.get(mediaType) ?? 0));
    }
  }

  const markdown = qualities.get('text/markdown') ?? 0;
  const html = qualities.get('text/html') ?? qualities.get('text/*') ?? qualities.get('*/*') ?? 0;
  return markdown > 0 && markdown >= html;
}
