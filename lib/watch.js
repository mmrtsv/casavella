// Tells the owner when Instagram stops: a programmed post or story that didn't go out, the stories' session (IG_SESSIONID)
// turned down, or the account's token (INSTAGRAM_TOKEN) no longer accepted. Runs from /api/social-cron after everything due has
// been published, between 08:00 and 22:00. One email (ALERT_TO) with whatever is new, and a push to the phones, at most
// once every 20 hours while it lasts. What was already told is in KV 'ig-alert':
// { told: [post id + its time], session, token, fails, checked, at }.
import { load } from './social.js';
import { ig, token } from './instagram.js';
import { appState, canApp } from './igapp.js';
import { dayText, madridParts } from './plan.js';
import { planNotice, send } from './email.js';
import { push } from './push.js';

const TO = 'marius@itsrever.com';
const HOUR = 3600e3, LATE = 45 * 60e3, AGAIN = 20 * HOUR, BACK = 21 * 24 * HOUR, SHOWN = 12;

// When a programmed post should have been out at the latest: a story may wait its grace for the link sticker (lib/instagram.js
// dueAt). Infinity for one that only the owner posts
function latest(p) {
  const wait = !p.story ? 0 : p.hand ? p.hand.grace : 180;
  return wait == null ? Infinity : Date.parse(p.schedule.at) + wait * 60e3 + LATE;
}
// The programmed posts and stories that didn't go out: they failed, or their time went by
export const missedOf = (S, now = Date.now()) => S.posts
  .filter(p => !p.published && p.schedule && Date.parse(p.schedule.at) <= now && (p.schedule.error || latest(p) <= now))
  .sort((a, b) => a.schedule.at.localeCompare(b.schedule.at));
const keyOf = p => `${p.id}@${p.schedule.at}`;
const reason = p => p.schedule.renderError || p.schedule.error || p.schedule.app?.error || (p.schedule.image ? 'encara no ha sortit' : 'no té la imatge feta');

// The token still works. Asked once a day; when it fails, again on the next runs, and it counts as broken the third time in a
// row, so a bad moment at Instagram isn't an alarm. Returns Instagram's message, or ''
async function tokenError(env, A, day) {
  if (!env.INSTAGRAM_TOKEN || (A.checked === day && !A.fails)) return '';
  try {
    await ig(env, await token(env), '/me?fields=user_id');
    Object.assign(A, { checked: day, fails: 0, token: '' });
    return '';
  } catch (e) {
    A.checked = day; A.fails = Math.min((A.fails || 0) + 1, 3);
    return A.fails >= 3 ? String(e.message || e).slice(0, 200) : '';
  }
}

export async function watch(env) {
  if (!env.MAITE) return { skipped: 'not_configured' };
  const now = madridParts();
  if (now.hour < 8 || now.hour >= 22) return { skipped: 'night' };
  const before = (await env.MAITE.get('ig-alert')) || '{}', A = { told: [], ...JSON.parse(before) };
  const save = async () => { const s = JSON.stringify(A); if (s !== before) await env.MAITE.put('ig-alert', s); };

  const bad = await tokenError(env, A, now.date);
  const app = canApp(env) ? await appState(env).catch(() => null) : null;
  // Only the error of the session in use: one copied again hasn't been checked yet
  const lost = app?.error && app.from === env.IG_SESSIONID.slice(-12) ? app.error : '';
  if (!lost) A.session = '';
  const missed = missedOf(await load(env)).filter(p => Date.parse(p.schedule.at) > Date.now() - BACK);
  A.told = A.told.filter(k => missed.some(p => keyOf(p) === k));
  const fresh = missed.filter(p => !A.told.includes(keyOf(p)));
  const news = fresh.length || (bad && !A.token) || (lost && !A.session);
  if (!news || Date.now() - Date.parse(A.at || 0) < AGAIN) { await save(); return { missed: missed.length, told: false }; }

  const posts = fresh.filter(p => !p.story).length, stories = fresh.length - posts;
  const count = [posts && (posts === 1 ? '1 post' : `${posts} posts`), stories && (stories === 1 ? '1 story' : `${stories} stories`)].filter(Boolean).join(' i ');
  const title = fresh.length ? `Instagram: ${fresh.length === 1 ? 'no ha sortit' : 'no han sortit'} ${count}` : 'Instagram: cal renovar la connexió';
  const intro = [
    fresh.some(p => p.schedule.error) ? 'El que ha fallat no es torna a provar sol: cal programar-ho de nou a Maite.' : '',
    bad ? "Instagram no accepta la clau dels posts. Cal generar-ne una de nova i canviar INSTAGRAM_TOKEN a Cloudflare." : '',
    lost ? "Instagram no accepta la sessió de les stories. Cal copiar-la de nou i canviar IG_SESSIONID a Cloudflare." : '',
  ].filter(Boolean).join(' ');
  const items = [
    ...(bad ? [['INSTAGRAM_TOKEN', bad]] : []), ...(lost ? [['IG_SESSIONID', lost]] : []),
    // The latest ones; the rest are in Maite
    ...fresh.slice(-SHOWN).map(p => { const at = madridParts(Date.parse(p.schedule.at)); return [`${p.story ? 'Story' : 'Post'}, ${dayText(at.date)}, ${at.time}`, `${p.auto?.why || p.menu?.title || ''}${p.auto?.why || p.menu?.title ? '. ' : ''}Motiu: ${reason(p)}`]; }),
  ];
  const link = 'https://maite.' + new URL(env.SITE_URL || 'https://casavellarural.com').hostname.replace(/^www\./, '') + '/#/social/plan';
  const to = (env.ALERT_TO || TO).split(',').map(s => s.trim()).filter(Boolean);
  // Not sent: nothing is marked as told, and the next run tries again
  if (!await send(env, planNotice(env, { to, subject: title, title, intro, items, link }))) { await save(); return { missed: missed.length, told: false, error: 'mail' }; }
  A.told.push(...fresh.map(keyOf));
  Object.assign(A, { at: new Date().toISOString(), token: bad ? 'told' : A.token || '', session: lost ? 'told' : '' });
  await save();
  await push(env, { title, body: intro, open: 'plan' }).catch(() => {});
  return { missed: missed.length, told: true };
}
