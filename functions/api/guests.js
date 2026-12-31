// POST /api/guests  { r, people: [...] }  The travellers' details from /registre (lib/guests.js). r: the code of the link.
// Answers never carry the details back: whoever has the link can send them (again, if something was wrong), not read them.
// Errors the page explains: link (wrong, cancelled or past), people (how many), fields ({ i, fields } per traveller).
import { json } from '../../lib/booking.js';
import { content } from '../../lib/stays.js';
import { fromLink, traveller, ageOn, save } from '../../lib/guests.js';
import { pushLater, nights, stayName, phrase } from '../../lib/push.js';

export async function onRequestPost({ request, env, waitUntil }) {
  const b = await request.json().catch(() => ({}));
  const hit = await fromLink(env, b?.r).catch(() => null);
  if (!hit) return json({ error: 'link' }, 404);
  const max = (await content(env))[hit.b.stay].max;
  if (!Array.isArray(b.people) || !b.people.length || b.people.length > Math.max(max, hit.b.guests || 0)) return json({ error: 'people' }, 400);
  const list = b.people.map(x => traveller(x, hit.b.first));
  const wrong = list.map((x, i) => ({ i, fields: x.bad })).filter(x => x.fields);
  if (wrong.length) return json({ error: 'fields', wrong }, 400);
  const people = list.map(x => x.person);
  if (!people.some(p => ageOn(p.birth, hit.b.first) >= 18)) return json({ error: 'adult' }, 400);
  await save(env, hit.b, people);
  const first = !hit.b.formDone;
  // New details have to be sent to the Mossos again
  await hit.cal.patch(hit.b.id, { extendedProperties: { private: { regDone: 'yes', regPeople: String(people.length), police: '' } } });
  if (first) pushLater(waitUntil, env, { title: 'Dades dels hostes rebudes', body: phrase(hit.b.name || hit.b.title, stayName(hit.b.stay), nights(hit.b.first, hit.b.until)), type: 'docs', stay: hit.b.stay, id: hit.b.id });
  return json({ ok: true });
}
