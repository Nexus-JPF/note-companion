/** Adds a page's search params to `path`, so a redirect does not drop them. */
export function withQuery(
  path: string,
  searchParams: Record<string, string | string[] | undefined>
): string {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(searchParams)) {
    for (const item of [value ?? []].flat()) query.append(key, item);
  }
  const queryString = query.toString();
  return queryString ? `${path}?${queryString}` : path;
}
