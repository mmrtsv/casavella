// GET  /api/maite/guests?stay=…&id=…  The travellers' details the guest filled in at /registre, ready to read (lib/guests.js)
// POST /api/maite/guests  { stay, id }  Sends the guest the email with the link to the form, now
import { STAYS, configured, calendar, today, json } from '../../../lib/booking.js';
import { asBooking } from '../../../lib/maite.js';
import { load, rowsOf, sendForm, withDays } from '../../../lib/guests.js';

export async function onRequestGet({ request, env }) {
  const u = new URL(request.url), stay = u.searchParams.get('stay'), id = u.searchParams.get('id');
  if (!STAYS[stay] || !id) return json({ error: 'bad_request' }, 400);
  const saved = env.MAITE && await load(env, stay, id);
  return json({ at: saved?.at || '', people: (saved?.people || []).map(p => ({ name: [p.name, p.surname, p.surname2].filter(Boolean).join(' '), rows: rowsOf(p) })) });
}

export async function onRequestPost({ request, env }) {
  const b = await request.json().catch(() => ({}));
  if (!STAYS[b.stay] || typeof b.id !== 'string') return json({ error: 'bad_request' }, 400);
  if (!configured(env, b.stay) || !env.MAITE) return json({ error: 'not_configured' }, 503);
  const cal = await calendar(env, b.stay), ev = await cal.get(b.id);
  if (!ev || ev.status === 'cancelled') return json({ error: 'not_found' }, 404);
  const bk = asBooking(b.stay, withDays(ev));
  if (!['paid', 'manual'].includes(bk.kind) || bk.until < today()) return json({ error: 'kind' }, 400);
  if (!bk.email) return json({ error: 'email' }, 400);
  const out = await sendForm(env, cal, b.stay, ev);
  if (!out) return json({ error: 'form_email' }, 502);
  return json({ ok: true, booking: asBooking(b.stay, withDays(out)) });
}
