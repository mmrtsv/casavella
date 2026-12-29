// What Google Search shows of the web: clicks, impressions and average position, with the searches and the pages behind
// them, read from Search Console (Search Console API, searchAnalytics.query).
// Uses the calendars' service account (GOOGLE_SA_EMAIL, GOOGLE_SA_KEY). To let it read, once:
//  - Google Cloud, the service account's project: enable «Google Search Console API»;
//  - Search Console → the property → Settings → Users and permissions → Add user: the service account's address, as
//    «Restricted» (read only).
// The property is GSC_SITE, by default the domain property of SITE_URL ("sc-domain:casavellarural.com"). GSC=off stops it.
// Google's figures arrive two or three days late: a week that has just ended is still filling in.
// Used by the weekly email (lib/weekly.js) and by /api/search-console, which the SEO routine reads (docs/seo-rutina.md).
import { googleToken, addDays } from './booking.js';

const SCOPE = 'https://www.googleapis.com/auth/webmasters.readonly';
export const gscReady = env => env.GSC !== 'off' && !!(env.GOOGLE_SA_EMAIL && env.GOOGLE_SA_KEY);
export const gscSite = env => env.GSC_SITE || 'sc-domain:' + new URL(env.SITE_URL || 'https://casavellarural.com').hostname.replace(/^www\./, '');

async function query(env, token, body) {
  const r = await fetch(`https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(gscSite(env))}/searchAnalytics/query`, {
    method: 'POST', headers: { authorization: 'Bearer ' + token, 'content-type': 'application/json' }, body: JSON.stringify(body),
  });
  if (!r.ok) throw new Error('gsc ' + r.status + ' ' + (await r.text()).slice(0, 200));
  return (await r.json()).rows || [];
}
const row = r => ({ clicks: r.clicks || 0, impressions: r.impressions || 0, ctr: Math.round((r.ctr || 0) * 1000) / 10, position: Math.round((r.position || 0) * 10) / 10 });

// from (included) to (not included), as YYYY-MM-DD. limit: how many searches and pages to list
export async function searchConsole(env, from, to, limit = 25) {
  if (!gscReady(env)) return null;
  const token = await googleToken(env, SCOPE);
  const range = { startDate: from, endDate: addDays(to, -1), dataState: 'all' };
  const [total, queries, pages] = await Promise.all([
    query(env, token, range),
    query(env, token, { ...range, dimensions: ['query'], rowLimit: limit }),
    query(env, token, { ...range, dimensions: ['page'], rowLimit: limit }),
  ]);
  return {
    from, to, ...row(total[0] || {}),
    queries: queries.map(r => ({ query: r.keys[0], ...row(r) })),
    pages: pages.map(r => ({ page: r.keys[0], ...row(r) })),
  };
}
