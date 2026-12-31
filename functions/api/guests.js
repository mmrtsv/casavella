// POST /api/guests?r=<code of the link>  (body: the file)  One ID document from the guest's page, /registre (lib/guests.js).
// It goes to the booking's folder in Google Drive. Nothing here reads documents back: the link only lets someone add them.
// Errors the page explains: link (wrong, cancelled or past), doc_type, doc_size, full (too many files).
import { json } from '../../lib/booking.js';
import { fromLink, MAX_FILES } from '../../lib/guests.js';
import { saveDoc, driveConfigured, DOC_TYPES, DOC_MAX } from '../../lib/drive.js';
import { pushLater, nights, stayName, phrase } from '../../lib/push.js';

const EXT = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/heic': 'heic', 'image/heif': 'heif', 'image/webp': 'webp', 'application/pdf': 'pdf' };

export async function onRequestPost({ request, env, waitUntil }) {
  const type = (request.headers.get('content-type') || '').split(';')[0];
  if (!DOC_TYPES.includes(type)) return json({ error: 'doc_type' }, 400);
  if (Number(request.headers.get('content-length')) > DOC_MAX) return json({ error: 'doc_size' }, 400);
  if (!driveConfigured(env)) return json({ error: 'docs_not_configured' }, 503);
  const hit = await fromLink(env, new URL(request.url).searchParams.get('r')).catch(() => null);
  if (!hit) return json({ error: 'link' }, 404);
  const { cal, ev, b } = hit, n = (Number(ev.extendedProperties.private.regFiles) || 0) + 1;
  if (n > MAX_FILES) return json({ error: 'full' }, 400);
  const bytes = await request.arrayBuffer();
  if (!bytes.byteLength || bytes.byteLength > DOC_MAX) return json({ error: 'doc_size' }, 400);
  try { await saveDoc(env, cal, ev, b, { name: `Hoste ${String(n).padStart(2, '0')}.${EXT[type]}`, type, bytes }, { regFiles: String(n) }); }
  catch (e) { console.log('guest document', String(e.message || e)); return json({ error: 'drive' }, 502); }
  // The first document of a booking tells the phones; the rest of the files are the same news
  if (!b.docs) pushLater(waitUntil, env, { title: 'Documents rebuts', body: phrase(b.name || b.title, stayName(b.stay), nights(b.first, b.until)), type: 'docs', stay: b.stay, id: b.id });
  return json({ ok: true });
}
