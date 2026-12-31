// The travellers' details the law asks for (RD 933/2021): the house needs them for the Mossos' traveller register.
// Before the stay each booking gets an email (guestForm in email.js) with a link to /registre (functions/registre.js),
// where the guest fills in one form per traveller. No copies of ID documents: the data protection agency (AEPD, June 2025)
// says lodgings mustn't ask for them.
// The details are in the MAITE KV namespace, key "guests:<stay>:<event id>", and go by themselves three years after the stay,
// as long as the law asks to keep them. The booking's calendar event only holds the link's code (reg), when the emails
// went out (regAt, regAgain) and that the form is filled in (regDone).
import { STAYS, calendar, configured, addDays, isDate, today } from './booking.js';
import { asBooking } from './maite.js';
import { languageOf, madrid } from './review-requests.js';
import { guestForm, send } from './email.js';

const DAYS_BEFORE = 7;   // the email goes out this many days before the arrival
const REMIND_BEFORE = 2; // and once more this many days before, if the form is still empty
const KEEP_YEARS = 3;
const key = (stay, id) => `guests:${stay}:${id}`;
const site = env => (env.SITE_URL || 'https://casavellarural.com').replace(/\/$/, '');
const day = v => v.date || v.dateTime.slice(0, 10);
export const withDays = ev => ({ ...ev, first: day(ev.start), until: day(ev.end) });

// ---------- The link ----------
export const formLink = (env, stay, id, code) => `${site(env)}/registre?r=${stay}.${id}.${code}`;

// The booking a link is for, or null: wrong code, cancelled, or the stay is over
export async function fromLink(env, r) {
  const [stay, id, code] = String(r || '').split('.');
  if (!STAYS[stay] || !/^[\w-]{5,200}$/.test(id || '') || !/^[0-9a-f]{32}$/.test(code || '') || !configured(env, stay) || !env.MAITE) return null;
  const cal = await calendar(env, stay), ev = await cal.get(id);
  if (!ev || ev.status === 'cancelled' || ev.extendedProperties?.private?.reg !== code) return null;
  const b = asBooking(stay, withDays(ev));
  if (!['paid', 'manual'].includes(b.kind) || b.until < today()) return null;
  return { cal, ev, b };
}

// ---------- The details ----------
export const load = (env, stay, id) => env.MAITE.get(key(stay, id), 'json');
export const forget = (env, stay, id) => env.MAITE.delete(key(stay, id));
export async function save(env, b, people) {
  const until = new Date(b.until + 'T12:00:00Z');
  until.setUTCFullYear(until.getUTCFullYear() + KEEP_YEARS);
  await env.MAITE.put(key(b.stay, b.id), JSON.stringify({ at: new Date().toISOString(), people }), { expiration: Math.floor(until / 1000) });
}

export const DOCS = ['DNI', 'NIE', 'PAS'];
export const SEXES = ['F', 'M', 'X'];
// How a minor is related to an adult of the booking: the relations the Mossos' form takes, in short
export const KIN = ['child', 'grandchild', 'sibling', 'nephew', 'ward', 'other'];
const LETTERS = 'TRWAGMYFPDXBNJZSQVHLCKE';
const letterOk = n => { const m = n.replace(/^[XYZ]/, c => 'XYZ'.indexOf(c)).match(/^(\d{8})([A-Z])$/); return !!m && LETTERS[m[1] % 23] === m[2]; };
export function ageOn(birth, date) {
  return +date.slice(0, 4) - +birth.slice(0, 4) - (date.slice(5) < birth.slice(5) ? 1 : 0);
}

// One traveller as sent by the form → { person } or { bad: [fields] }. first: the arrival day, for the age
export function traveller(x, first) {
  const clip = (v, n = 80) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, n), code = (v, n) => clip(v, n).toUpperCase().replace(/[\s.-]/g, '');
  const p = {
    name: clip(x?.name), surname: clip(x?.surname), surname2: clip(x?.surname2), sex: clip(x?.sex, 1), birth: clip(x?.birth, 10), nation: code(x?.nation, 2),
    doc: clip(x?.doc, 3), number: code(x?.number, 24), support: code(x?.support, 14), kin: clip(x?.kin, 12),
    phone: clip(x?.phone, 40), email: clip(x?.email, 120),
    address: clip(x?.address, 160), postal: clip(x?.postal, 12), city: clip(x?.city), province: clip(x?.province), country: code(x?.country, 2),
  };
  const bad = [], need = (k, ok) => { if (!ok) bad.push(k); };
  need('name', p.name); need('surname', p.surname);
  need('sex', SEXES.includes(p.sex));
  const born = isDate(p.birth) && p.birth <= today() && p.birth > '1900-01-01';
  need('birth', born);
  need('nation', /^[A-Z]{2}$/.test(p.nation));
  const age = born ? ageOn(p.birth, first) : 99;
  // Under 14 the document isn't compulsory; if they have one, it is checked like the rest
  if (age >= 14 || p.number) {
    need('doc', DOCS.includes(p.doc));
    if (p.doc === 'PAS') { need('number', p.number.length >= 5); p.support = ''; }
    else { need('number', letterOk(p.number) && /^\d/.test(p.number) === (p.doc === 'DNI')); need('support', /^[A-Z0-9]{9}$/.test(p.support)); }
    if (p.doc === 'DNI') need('surname2', p.surname2);
  } else { p.doc = ''; p.support = ''; }
  if (age < 18) need('kin', KIN.includes(p.kin)); else p.kin = '';
  need('phone', p.phone.replace(/\D/g, '').length >= 6);
  need('email', /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(p.email));
  need('address', p.address.length >= 4); need('postal', p.postal.length >= 3); need('city', p.city); need('country', /^[A-Z]{2}$/.test(p.country));
  if (p.country === 'ES') { need('province', p.province); need('postal', /^\d{5}$/.test(p.postal)); } else p.province = '';
  return bad.length ? { bad: [...new Set(bad)] } : { person: p };
}

// As Maite reads them, in the order of the Mossos' form
const SEX_CA = { F: 'Dona', M: 'Home', X: 'Altres' }, DOC_CA = { DNI: 'DNI', NIE: 'NIE', PAS: 'Passaport' };
const KIN_CA = { child: 'Fill o filla', grandchild: 'Net o neta', sibling: 'Germà o germana', nephew: 'Nebot o neboda', ward: 'Tutelat o tutelada', other: 'Altres' };
export function rowsOf(p) {
  let names; try { names = new Intl.DisplayNames('ca', { type: 'region' }); } catch (e) {}
  const land = c => { try { return names?.of(c) || c; } catch (e) { return c; } };
  return [
    ['Document', p.number ? `${DOC_CA[p.doc]} ${p.number}` : 'Menor de 14 anys, sense document'], ['Número de suport', p.support],
    ['Nom', p.name], ['Primer cognom', p.surname], ['Segon cognom', p.surname2], ['Sexe', SEX_CA[p.sex]],
    ['Data de naixement', p.birth.split('-').reverse().join('/')], ['Nacionalitat', land(p.nation)], ['Parentesc', KIN_CA[p.kin]],
    ['Correu', p.email], ['Telèfon', p.phone],
    ['Adreça', p.address], ['Codi postal', p.postal], ['Municipi', p.city], ['Província', p.province], ['País', land(p.country)],
  ].filter(([, v]) => v).map(([k, v]) => ({ k, v }));
}

// ---------- The emails ----------
// Sends the link for one booking (its event) and notes it there. Returns the event as it is now, or null if the email failed
export async function sendForm(env, cal, stay, ev, again = false) {
  const p = ev.extendedProperties?.private || {}, b = asBooking(stay, withDays(ev));
  const code = p.reg || [...crypto.getRandomValues(new Uint8Array(16))].map(x => x.toString(16).padStart(2, '0')).join('');
  // The code is saved before the email leaves, so a link that arrives always works
  if (!p.reg) await cal.patch(b.id, { extendedProperties: { private: { reg: code } } });
  const ok = await send(env, guestForm(env, { name: b.name, email: b.email, stay, checkin: b.first, checkout: b.until, lang: await languageOf(env, p), link: formLink(env, stay, b.id, code), again })).catch(() => false);
  if (!ok) return null;
  return cal.patch(b.id, { extendedProperties: { private: again ? { regAgain: today() } : { regAt: today() } } });
}

// Once an hour from 10:00 to 21:00 Madrid time, called by the cron Worker (/api/social-cron): the email to who arrives in
// the next days, web and Maite bookings with an email, and the reminder. GUEST_FORMS=off stops it.
export async function sendGuestForms(env, now = madrid()) {
  if (env.GUEST_FORMS === 'off' || !env.MAITE || !env.RESEND_API_KEY || !env.GOOGLE_SA_KEY) return { skipped: 'not_configured' };
  if (now.hour < 10 || now.hour > 20) return { skipped: 'hours' };
  const slot = `${now.day} ${now.hour}`;
  if ((await env.MAITE.get('guest-forms', 'json'))?.slot === slot) return { skipped: 'done_this_hour' };
  await env.MAITE.put('guest-forms', JSON.stringify({ slot }));
  let sent = 0;
  for (const stay of Object.keys(STAYS).filter(k => configured(env, k))) {
    const cal = await calendar(env, stay);
    for (const e of await cal.events(now.day, addDays(now.day, DAYS_BEFORE + 1))) {
      const b = asBooking(stay, e), p = e.extendedProperties?.private || {};
      if (!['paid', 'manual'].includes(b.kind) || !b.email || p.regDone || b.first < now.day || b.first > addDays(now.day, DAYS_BEFORE)) continue;
      const again = !!p.regAt;
      if (again && (p.regAgain || p.regAt >= now.day || b.first > addDays(now.day, REMIND_BEFORE))) continue;
      if (await sendForm(env, cal, stay, e, again)) sent++;
    }
  }
  return { sent };
}
