import { env } from '../config/env';
import { PlatformKey, PlatformName } from '../types/models';

const PLATFORM_MAP: Record<string, PlatformName> = {
  amazon: 'Amazon',
  flipkart: 'Flipkart',
  myntra: 'Myntra',
  meesho: 'Meesho',
};

export function normalizePlatformName(platform: string): PlatformName {
  const mapped = PLATFORM_MAP[platform.trim().toLowerCase()];
  if (!mapped) {
    throw new Error(`Unsupported e-commerce platform: ${platform}`);
  }
  return mapped;
}

export function toPlatformKey(platform: string): PlatformKey {
  return normalizePlatformName(platform).toUpperCase() as PlatformKey;
}

export function validateProductUrl(rawUrl: string): { valid: boolean; normalizedUrl: string } {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return { valid: false, normalizedUrl: '' };
  }
  const withProtocol = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(withProtocol);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return { valid: false, normalizedUrl: '' };
    }
    return { valid: true, normalizedUrl: parsed.toString() };
  } catch {
    return { valid: false, normalizedUrl: '' };
  }
}

export function extractBaseProductUrl(rawOrTrackedUrl: string): string {
  const { valid, normalizedUrl } = validateProductUrl(rawOrTrackedUrl);
  if (!valid) return rawOrTrackedUrl;

  try {
    const parsed = new URL(normalizedUrl);
    if (parsed.hostname.includes('linksredirect.com')) {
      const inner = parsed.searchParams.get('url');
      if (inner) return inner;
    }
    if (parsed.hostname.includes('amazon.')) {
      parsed.searchParams.delete('tag');
    }
    return parsed.toString();
  } catch {
    return normalizedUrl;
  }
}

export function buildAffiliateUrl(platformInput: string, rawUrl: string): string {
  const platform = normalizePlatformName(platformInput);
  const baseUrl = extractBaseProductUrl(rawUrl);
  const { valid, normalizedUrl } = validateProductUrl(baseUrl);
  if (!valid) {
    throw new Error(`Invalid product URL for ${platform}: ${rawUrl}`);
  }

  if (platform === 'Amazon') {
    const url = new URL(normalizedUrl);
    url.searchParams.set('tag', env.amazonAssociateTag);
    return url.toString();
  }

  // CueLinks monetized wrapper for Flipkart, Myntra, and Meesho
  const cuelinks = new URL('https://linksredirect.com/');
  cuelinks.searchParams.set('pub_id', 'erafit');
  cuelinks.searchParams.set('subid', env.cuelinksSubId);
  cuelinks.searchParams.set('url', normalizedUrl);
  return cuelinks.toString();
}
