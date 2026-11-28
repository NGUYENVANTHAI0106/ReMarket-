import { describe, expect, it } from 'vitest';
import { isExternalListingImageUrl } from './listingImageUrl';

describe('isExternalListingImageUrl', () => {
  it('allows HTTPS demo photos from the configured image host', () => {
    expect(isExternalListingImageUrl('https://images.unsplash.com/photo-123?auto=format')).toBe(true);
  });

  it('rejects insecure, untrusted, and credential-bearing URLs', () => {
    expect(isExternalListingImageUrl('http://images.unsplash.com/photo-123')).toBe(false);
    expect(isExternalListingImageUrl('https://images.unsplash.com.example.com/photo-123')).toBe(false);
    expect(isExternalListingImageUrl('https://user@images.unsplash.com/photo-123')).toBe(false);
  });
});
