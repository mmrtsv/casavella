// GET /api/search-console?days=28   What Google Search showed of the web, for the SEO routine (docs/seo-rutina.md): clicks,
// impressions, click rate and average position, the searches and the pages behind them, and the same period just before,
// to compare. days: 7 to 90 (28 by default). The period ends three days ago, because Google's figures arrive late.
// Reads Search Console with the calendars' service account (lib/gsc.js), so the routine never holds a Google key.
// Guarded like /api/social-stats, with the header authorization: Bearer <SOCIAL_CRON_SECRET>.
import { addDays, json, today } from '../../lib/booking.js';
import { gscReady, gscSite, searchConsole } from '../../lib/gsc.js';

export async function onRequestGet({ request, env }) {
  const secret = env.SOCIAL_CRON_SECRET;
  if (!secret || request.headers.get('authorization') !== 'Bearer ' + secret) return json({ error: 'access' }, 401);
  if (!gscReady(env)) return json({ error: 'gsc_not_configured' }, 503);
  const days = Math.min(90, Math.max(7, parseInt(new URL(request.url).searchParams.get('days'), 10) || 28));
  const to = addDays(today(), -2), from = addDays(to, -days);
  try {
    const [now, before] = await Promise.all([searchConsole(env, from, to, 50), searchConsole(env, addDays(from, -days), from, 50)]);
    return json({ site: gscSite(env), days, ...now, before });
  } catch (e) { return json({ error: 'gsc', detail: e.message }, 502); }
}
