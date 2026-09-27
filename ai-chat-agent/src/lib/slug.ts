/**
 * Turn a business name into a stable id used in the embed snippet.
 * "Cedar & Stone LLC" -> "cedar-stone"
 * Slugs must stay stable: changing one breaks the client's live embed.
 */
export function slugify(value: string): string {
  return value
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}

/**
 * Append a numeric suffix until the slug is free, so two businesses with the
 * same name ("Smith Plumbing" in two cities) can coexist.
 */
export async function uniqueSlug(
  desired: string,
  taken: string[],
): Promise<string> {
  const base = desired || 'client';
  if (!taken.includes(base)) return base;
  for (let n = 2; n < 100; n += 1) {
    const candidate = `${base}-${n}`;
    if (!taken.includes(candidate)) return candidate;
  }
  return `${base}-${Date.now().toString(36)}`;
}
