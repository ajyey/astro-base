export type JsonLdValue = Record<string, unknown> | Record<string, unknown>[];

export function buildPageTitle(title: string | undefined, siteName: string): string {
  const pageTitle = title?.trim();
  if (!pageTitle || pageTitle === siteName || pageTitle.endsWith(`| ${siteName}`)) {
    return pageTitle || siteName;
  }
  return `${pageTitle} | ${siteName}`;
}

export function serializeJsonLd(value: JsonLdValue): string {
  return JSON.stringify(value)
    .replaceAll('<', '\\u003c')
    .replaceAll('>', '\\u003e')
    .replaceAll('&', '\\u0026');
}
