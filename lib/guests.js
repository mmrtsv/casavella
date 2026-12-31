// The guests' ID documents, which the house needs for the Mossos' traveller register (RD 933/2021).
// Before the stay each booking gets an email (docsRequest in email.js) with a link to /registre (functions/registre.js),
// where the guest uploads a photo of each document. It goes to the booking's folder in Google Drive (saveDoc in drive.js),
// like the ones uploaded from Maite. The booking's calendar event holds the link's code (reg), when the email went out
// (regAt) and how many files came from the link (regFiles).
import { STAYS, calendar, configured, addDays, today, settings } from './booking.js';
import { asBooking } from './maite.js';
import { languageOf, madrid } from './review-requests.js';
import { docsRequest, send } from './email.js';

const DAYS_BEFORE = 2; // the email goes out this many days before the arrival, at check-in time (48 hours before)
const WAIT = 60 * 60 * 1000; // and never sooner than an hour after the booking was made, for the ones made later than that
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

// ---------- The email ----------
// Sends the link for one booking (its event) and notes it there. Returns the event as it is now, or null if the email failed
export async function askDocs(env, cal, stay, ev) {
  const p = ev.extendedProperties?.private || {}, b = asBooking(stay, withDays(ev));
  const code = p.reg || [...crypto.getRandomValues(new Uint8Array(16))].map(x => x.toString(16).padStart(2, '0')).join('');
  // The code is saved before the email leaves, so a link that arrives always works
  if (!p.reg) await cal.patch(b.id, { extendedProperties: { private: { reg: code } } });
  const ok = await send(env, docsRequest(env, { name: b.name, email: b.email, stay, checkin: b.first, checkout: b.until, lang: await languageOf(env, p), link: docsLink(env, stay, b.id, code) })).catch(() => false);
  if (!ok) return null;
  return cal.patch(b.id, { extendedProperties: { private: { regAt: today() } } });
}

// Every quarter of an hour, called by the cron Worker (/api/social-cron): the email 48 hours before check-in, or an hour
// after booking if that is later, once per web or Maite booking with an email. DOCS_EMAILS=off stops it.
export async function askDueDocs(env, now = { ...madrid(), at: Date.now() }) {
  if (env.DOCS_EMAILS === 'off' || !env.MAITE || !env.RESEND_API_KEY || !env.GOOGLE_SA_KEY) return { skipped: 'not_configured' };
  const slot = Math.floor(now.at / (15 * 60 * 1000));
  if ((await env.MAITE.get('docs-emails', 'json'))?.slot === slot) return { skipped: 'done' };
  await env.MAITE.put('docs-emails', JSON.stringify({ slot }));
  // Only bookings made since this first ran, as the owner asked; the earlier ones can be asked from Maite
  let since = await env.MAITE.get('docs-since');
  if (!since) await env.MAITE.put('docs-since', since = new Date(now.at).toISOString());
  const checkin = parseInt((await settings(env)).rules.checkin, 10) || 15, last = addDays(now.day, DAYS_BEFORE);
  let sent = 0;
  for (const stay of Object.keys(STAYS).filter(k => configured(env, k))) {
    const cal = await calendar(env, stay);
    for (const e of await cal.events(now.day, addDays(last, 1))) {
      const b = asBooking(stay, e), p = e.extendedProperties?.private || {};
      if (!['paid', 'manual'].includes(b.kind) || !b.email || p.regAt || p.docs === 'yes' || b.until <= now.day) continue;
      if (!(e.created >= since) || now.at < Date.parse(e.created) + WAIT) continue;
      if (b.first > last || (b.first === last && now.hour < checkin)) continue;
      if (await askDocs(env, cal, stay, e)) sent++;
    }
  }
  return { sent };
}
