// POST /api/maite/guests  { stay, id }  Sends the guest the email with the link to upload the ID documents, now (lib/guests.js)
import { STAYS, configured, calendar, today, json } from '../../../lib/booking.js';
import { asBooking } from '../../../lib/maite.js';
import { driveConfigured } from '../../../lib/drive.js';
import { askDocs, withDays } from '../../../lib/guests.js';

export async function onRequestPost({ request, env }) {
  const b = await request.json().catch(() => ({}));
  if (!STAYS[b.stay] || typeof b.id !== 'string') return json({ error: 'bad_request' }, 400);
  if (!configured(env, b.stay) || !driveConfigured(env)) return json({ error: 'not_configured' }, 503);
  const cal = await calendar(env, b.stay), ev = await cal.get(b.id);
  if (!ev || ev.status === 'cancelled') return json({ error: 'not_found' }, 404);
  const bk = asBooking(b.stay, withDays(ev));
  if (!['paid', 'manual'].includes(bk.kind) || bk.until < today()) return json({ error: 'kind' }, 400);
  if (!bk.email) return json({ error: 'email' }, 400);
  const out = await askDocs(env, cal, b.stay, ev);
  if (!out) return json({ error: 'docs_email' }, 502);
  return json({ ok: true, booking: asBooking(b.stay, withDays(out)) });
}
