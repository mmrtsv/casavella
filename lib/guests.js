// The guests' ID documents, which the house needs for the Mossos' traveller register (RD 933/2021).
// Before the stay each booking gets an email (docsRequest in email.js) with a link to /registre (functions/registre.js),
// where the guest uploads a photo of each document. It goes to the booking's folder in Google Drive (saveDoc in drive.js),
// like the ones uploaded from Maite. The booking's calendar event holds the link's code (reg), when the emails went out
// (regAt, regAgain) and how many files came from the link (regFiles).
import { STAYS, calendar, configured, addDays, today } from './booking.js';
import { asBooking } from './maite.js';
import { languageOf, madrid } from './review-requests.js';
import { docsRequest, send } from './email.js';

const DAYS_BEFORE = 7;   // the email goes out this many days before the arrival
const REMIND_BEFORE = 2; // and once more this many days before, if there are no documents yet
export const MAX_FILES = 20; // per booking, from the link
const site = env => (env.SITE_URL || 'https://casavellarural.com').replace(/\/$/, '');
const day = v => v.date || v.dateTime.slice(0, 10);
export const withDays = ev => ({ ...ev, first: day(ev.start), until: day(ev.end) });

// ---------- The link ----------
export const docsLink = (env, stay, id, code) => `${site(env)}/registre?r=${stay}.${id}.${code}`;

// The booking a link is for, or null: wrong code, cancelled, or the stay is over
export async function fromLink(env, r) {
  const [stay, id, code] = String(r || '').split('.');
  if (!STAYS[stay] || !/^[\w-]{5,200}$/.test(id || '') || !/^[0-9a-f]{32}$/.test(code || '') || !configured(env, stay)) return null;
  const cal = await calendar(env, stay), ev = await cal.get(id);
  if (!ev || ev.status === 'cancelled' || ev.extendedProperties?.private?.reg !== code) return null;
  const b = asBooking(stay, withDays(ev));
  if (!['paid', 'manual'].includes(b.kind) || b.until < today()) return null;
  return { cal, ev, b };
}

// ---------- The emails ----------
// Sends the link for one booking (its event) and notes it there. Returns the event as it is now, or null if the email failed
export async function askDocs(env, cal, stay, ev, again = false) {
  const p = ev.extendedProperties?.private || {}, b = asBooking(stay, withDays(ev));
  const code = p.reg || [...crypto.getRandomValues(new Uint8Array(16))].map(x => x.toString(16).padStart(2, '0')).join('');
  // The code is saved before the email leaves, so a link that arrives always works
  if (!p.reg) await cal.patch(b.id, { extendedProperties: { private: { reg: code } } });
  const ok = await send(env, docsRequest(env, { name: b.name, email: b.email, stay, checkin: b.first, checkout: b.until, lang: await languageOf(env, p), link: docsLink(env, stay, b.id, code), again })).catch(() => false);
  if (!ok) return null;
  return cal.patch(b.id, { extendedProperties: { private: again ? { regAgain: today() } : { regAt: today() } } });
}

// Once an hour from 10:00 to 21:00 Madrid time, called by the cron Worker (/api/social-cron): the email to who arrives in
// the next days, web and Maite bookings with an email, and the reminder. DOCS_EMAILS=off stops it.
export async function askDueDocs(env, now = madrid()) {
  if (env.DOCS_EMAILS === 'off' || !env.MAITE || !env.RESEND_API_KEY || !env.GOOGLE_SA_KEY) return { skipped: 'not_configured' };
  if (now.hour < 10 || now.hour > 20) return { skipped: 'hours' };
  const slot = `${now.day} ${now.hour}`;
  if ((await env.MAITE.get('docs-emails', 'json'))?.slot === slot) return { skipped: 'done_this_hour' };
  await env.MAITE.put('docs-emails', JSON.stringify({ slot }));
  // Only bookings made since this first ran, as the owner asked; the earlier ones can be asked from Maite
  let since = await env.MAITE.get('docs-since');
  if (!since) await env.MAITE.put('docs-since', since = new Date().toISOString());
  let sent = 0;
  for (const stay of Object.keys(STAYS).filter(k => configured(env, k))) {
    const cal = await calendar(env, stay);
    for (const e of await cal.events(now.day, addDays(now.day, DAYS_BEFORE + 1))) {
      const b = asBooking(stay, e), p = e.extendedProperties?.private || {};
      if (!['paid', 'manual'].includes(b.kind) || !b.email || !(e.created >= since) || p.docs === 'yes' || b.first < now.day || b.first > addDays(now.day, DAYS_BEFORE)) continue;
      const again = !!p.regAt;
      if (again && (p.regAgain || p.regAt >= now.day || b.first > addDays(now.day, REMIND_BEFORE))) continue;
      if (await askDocs(env, cal, stay, e, again)) sent++;
    }
  }
  return { sent };
}
