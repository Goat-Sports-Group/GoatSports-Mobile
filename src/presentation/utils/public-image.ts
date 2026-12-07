export function publicImageUrl(uri?: string | null): string | undefined {
  if (!uri) return undefined;
  return uri.startsWith('/assets/') ? `https://www.goatsports.click${uri}` : uri;
}
