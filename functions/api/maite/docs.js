// POST /api/maite/docs?stay=…&id=…&name=dni.jpg  (body: the file)  Uploads one ID document for a booking to Google Drive.
// (saveDoc in lib/drive.js: the booking's folder, its number and the checklist).
import { STAYS, configured, calendar, json } from '../../../lib/booking.js';
import { asBooking } from '../../../lib/maite.js';
import { saveDoc, driveConfigured, DOC_TYPES, DOC_MAX } from '../../../lib/drive.js';
import { pushLater, nights, stayName, phrase } from '../../../lib/push.js';

export async function onRequestPost({ request, env, data, waitUntil }) {
  const u = new URL(request.url), stay = u.searchParams.get('stay'), id = u.searchParams.get('id');
  const name = (u.searchParams.get('name') || 'document').replace(/[\\/:*?"<>|\u0000-\u001f]+/g, ' ').trim().slice(0, 120) || 'document';
  const type = (request.headers.get('content-type') || '').split(';')[0];
  if (!STAYS[stay] || !id) return json({ error: 'bad_request' }, 400);
  if (!DOC_TYPES.includes(type)) return json({ error: 'doc_type' }, 400);
  if (!configured(env, stay)) return json({ error: 'not_configured' }, 503);
  if (!driveConfigured(env)) return json({ error: 'docs_not_configured' }, 503);
  const bytes = await request.arrayBuffer();
  if (!bytes.byteLength || bytes.byteLength > DOC_MAX) return json({ error: 'doc_size' }, 400);

  const cal = await calendar(env, stay), ev = await cal.get(id);
  if (!ev || ev.status === 'cancelled') return json({ error: 'not_found' }, 404);
  const day = v => v.date || v.dateTime.slice(0, 10), b = asBooking(stay, { ...ev, first: day(ev.start), until: day(ev.end) });
  if (!['paid', 'pending', 'manual'].includes(b.kind)) return json({ error: 'kind' }, 400);

  const first = ev.extendedProperties?.private?.docs !== 'yes';
  let out;
  try { out = await saveDoc(env, cal, ev, b, { name, type, bytes }, { checkedBy: data.user }); }
  catch (e) { return json({ error: 'drive', detail: String(e.message || e) }, 502); }
  // The first document of a booking tells the other phones; the rest of the files are the same news
  if (first) pushLater(waitUntil, env, { title: 'Documents rebuts', body: phrase(b.name || b.title, stayName(stay), nights(b.first, b.until)), type: 'docs', stay, id }, data.user);
  return json({ ok: true, booking: asBooking(stay, { ...out, first: day(out.start), until: day(out.end) }) });
}
