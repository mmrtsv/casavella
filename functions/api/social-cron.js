// POST /api/social-cron   Publishes the programmed Instagram posts whose time has come, keeps Maite's own Instagram plan going
// (lib/plan.js: the week's plan, the menus' reminders, their images), tells the owner what didn't go out (lib/watch.js), posts the weekly SEO routine's Google listing posts on
// their day (lib/gbp.js; each Instagram feed post goes to the listing too) and sends the day's review emails
// and the ones asking for the ID documents (lib/guests.js)
// (lib/review-requests.js), the weekly summary on Mondays and the push for yesterday's tables without an amount (lib/weekly.js).
// Called every few minutes by the
// cron Worker in cron/ with the header authorization: Bearer <SOCIAL_CRON_SECRET>. Lives outside /api/maite/ because
// Cloudflare Access only lets people in there; the secret is what guards it.
import { json } from '../../lib/booking.js';
import { runDue } from '../../lib/instagram.js';
import { sendReviewRequests } from '../../lib/review-requests.js';
import { askDueDocs } from '../../lib/guests.js';
import { tick } from '../../lib/plan.js';
import { watch } from '../../lib/watch.js';
import { runGoogleQueue } from '../../lib/gbp.js';
import { pushOwedTables, sendWeekly } from '../../lib/weekly.js';

export async function onRequestPost({ request, env }) {
  const secret = env.SOCIAL_CRON_SECRET;
  if (!secret || request.headers.get('authorization') !== 'Bearer ' + secret) return json({ error: 'access' }, 401);
  // The review emails go out once a day; most calls return straight away
  const reviews = await sendReviewRequests(env).catch(e => ({ error: e.message }));
  // The guests' ID documents, asked for days before each arrival (once an hour)
  const documents = await askDueDocs(env).catch(e => ({ error: e.message }));
  const plan = await tick(env).catch(e => ({ error: e.message }));
  const published = await runDue(env).catch(e => ({ error: e.message }));
  // What didn't go out, and the Instagram keys that stopped working: an email and a push to the owner
  const alert = await watch(env).catch(e => ({ error: e.message }));
  // The weekly SEO routine's posts for the Google listing, on their day
  const google = await runGoogleQueue(env).catch(e => ({ error: e.message }));
  // Mondays from 10:00, after the plan (08:00) and the SEO routine: the summary for the week; every day, yesterday's tables
  const weekly = await sendWeekly(env).catch(e => ({ error: e.message }));
  const owed = await pushOwedTables(env).catch(e => ({ error: e.message }));
  return json({ plan, published, alert, reviews, documents, google, weekly, owed });
}
