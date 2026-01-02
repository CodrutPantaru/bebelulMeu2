export const PROFITSHARE_CONFIG = {
  // Profitshare redirect base (prepend query). Adjust if you change destination.
  // This sends users through Profitshare to an eMAG search with the encoded query.
  redirectBase: 'https://l.profitshare.ro/l/15240075',
  // Fallback search if redirectBase is empty
  fallbackSearchBase: 'https://www.google.com/search?q='
};

export function buildAffiliateLink(query: string): string {
  const encodedQuery = encodeURIComponent(query.trim());
  if (PROFITSHARE_CONFIG.redirectBase) {
    const emagTarget = `https://www.emag.ro/search/${encodedQuery}`;
    const sep = PROFITSHARE_CONFIG.redirectBase.includes('?') ? '&' : '?';
    return `${PROFITSHARE_CONFIG.redirectBase}${sep}redirect=${encodeURIComponent(emagTarget)}`;
  }
  return `${PROFITSHARE_CONFIG.fallbackSearchBase}${encodedQuery}`;
}
