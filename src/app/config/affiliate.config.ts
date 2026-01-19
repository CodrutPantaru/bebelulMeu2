export const PROFITSHARE_CONFIG = {
  // Profitshare redirect base for Romania (prepend query).
  // This sends users through Profitshare to an eMAG search with the encoded query.
  // Only available on premium (Romania) platform
  redirectBase: 'https://l.profitshare.ro/l/15240075',
  // Fallback search if redirectBase is empty
  fallbackSearchBase: 'https://www.google.com/search?q='
};

/**
 * Amazon affiliate configurations by country
 * Add your affiliate IDs here: https://associates.amazon.{domain}
 * Format: tag=your-affiliate-id-xx (replace xx with country code)
 */
export const AMAZON_AFFILIATE_CONFIG: { [key: string]: { domain: string; tag: string } } = {
  // US - miobebe00-20
  'en-US': { domain: 'amazon.com', tag: 'miobebe00-20' },
  'en': { domain: 'amazon.com', tag: 'miobebe00-20' },
  
  // UK - TODO: Get your UK Associate ID from https://associates.amazon.co.uk
  'en-GB': { domain: 'amazon.co.uk', tag: 'miobebeuk-21' },
  
  // France - miobebeuk0a-21
  'fr-FR': { domain: 'amazon.fr', tag: 'miobebeuk0a-21' },
  'fr': { domain: 'amazon.fr', tag: 'miobebeuk0a-21' },
  
  // Germany - miobebeuk01-21
  'de-DE': { domain: 'amazon.de', tag: 'miobebeuk01-21' },
  'de': { domain: 'amazon.de', tag: 'miobebeuk01-21' },
  
  // Italy - miobebeuk02-21
  'it-IT': { domain: 'amazon.it', tag: 'miobebeuk02-21' },
  'it': { domain: 'amazon.it', tag: 'miobebeuk02-21' },
  
  // Spain - miobebeuk0a2-21
  'es-ES': { domain: 'amazon.es', tag: 'miobebeuk0a2-21' },
  'es': { domain: 'amazon.es', tag: 'miobebeuk0a2-21' },
  
  // Canada - TODO: Get your CA Associate ID from https://associates.amazon.ca
  'en-CA': { domain: 'amazon.ca', tag: 'miobebeca-20' },
  'fr-CA': { domain: 'amazon.ca', tag: 'miobebeca-20' },
};

export const GOOGLE_FALLBACK = 'https://www.google.com/search?q=';

/**
 * Determine if we're on Romania platform (bebelulmeu.ro)
 */
function isPlatformRomania(): boolean {
  if (typeof window === 'undefined') return false;
  const hostname = window.location.hostname;
  return hostname.includes('bebelulmeu.ro') || hostname === '127.0.0.1';
}

export function buildAffiliateLink(
  query: string,
  isPlatformAd: boolean = false,
  affiliateLocale?: string
): string {
  const encodedQuery = encodeURIComponent(query.trim());

  // 1) Romania -> eMAG via Profitshare (single source of truth)
  const isRo = affiliateLocale === 'emag-ro' || isPlatformRomania();
  if (isRo && PROFITSHARE_CONFIG.redirectBase) {
    const emagTarget = `https://www.emag.ro/search/${encodedQuery}`;
    const sep = PROFITSHARE_CONFIG.redirectBase.includes('?') ? '&' : '?';
    return `${PROFITSHARE_CONFIG.redirectBase}${sep}redirect=${encodeURIComponent(emagTarget)}`;
  }

  // 2) Non-RO -> Amazon (with or without tag)
  const locale = affiliateLocale || 'en-US';
  const config = AMAZON_AFFILIATE_CONFIG[locale] || AMAZON_AFFILIATE_CONFIG['en-US'];

  if (config?.domain) {
    const base = `https://${config.domain}/s?k=${encodedQuery}&ref=nb_sb_noss`;
    if (config.tag && !config.tag.includes('your-')) {
      return `${base}&tag=${config.tag}`;
    }
    // fallback to non-affiliate Amazon instead of Google
    return base;
  }

  // 3) Last resort: Google
  return `${GOOGLE_FALLBACK}${encodedQuery}`;
}
