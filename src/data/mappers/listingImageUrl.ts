const externalImageHosts = new Set(['images.unsplash.com']);

export function isExternalListingImageUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === 'https:'
      && externalImageHosts.has(url.hostname)
      && !url.username
      && !url.password;
  } catch {
    return false;
  }
}
