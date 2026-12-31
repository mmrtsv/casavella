// GET /registre?r=<stay>.<event id>.<code>&lang=es   The page the guest reaches from the email (lib/guests.js) to upload the
// ID documents. Drawn here and not by build.py: it depends on the booking, and nobody else should find it.
// It carries no analytics, and the address (which holds the code) is never sent to other sites.
import { STAYS } from '../lib/booking.js';
import { content } from '../lib/stays.js';
import { esc, langOf } from '../lib/email.js';
import { languageOf } from '../lib/review-requests.js';
import { fromLink } from '../lib/guests.js';

const T = {
  title: ["Documents d'identitat", 'Documentos de identidad', 'ID documents'],
  why: ["La llei ens obliga a comunicar als Mossos d'Esquadra qui s'allotja a casa. Pugeu una foto del DNI per les dues cares, o de la pàgina del passaport amb la foto, de cada persona.", "La ley nos obliga a comunicar a los Mossos d'Esquadra quién se aloja en casa. Subid una foto del DNI por las dos caras, o de la página del pasaporte con la foto, de cada persona.", "Spanish law requires us to tell the Catalan police (Mossos d'Esquadra) who is staying. Upload a photo of both sides of each person's ID card, or of the passport page with the photo."],
  or: ['Si us estimeu més no enviar cap foto, porteu els documents el dia que arribeu i prendrem les dades allà.', 'Si preferís no enviar ninguna foto, traed los documentos el día que lleguéis y tomaremos los datos allí.', "If you'd rather not send a photo, bring the documents on the day you arrive and we'll take the details there."],
  gone: ['Aquest enllaç no funciona', 'Este enlace no funciona', "This link doesn't work"],
  goneText: ["Pot ser que l'estada ja hagi passat o que s'hagi cancel·lat. Escriviu-nos i us n'enviarem un altre:", 'Puede que la estancia ya haya pasado o que se haya cancelado. Escribidnos y os enviaremos otro:', 'The stay may be over or cancelled. Write to us and we will send you another one:'],
  pick: ['Tria les fotos', 'Elige las fotos', 'Choose photos'], more: ["Afegeix-ne més", 'Añadir más', 'Add more'],
  formats: ['Fotos o PDF, fins a 15 MB cada un.', 'Fotos o PDF, hasta 15 MB cada uno.', 'Photos or PDF, up to 15 MB each.'],
  sending: ['Pujant', 'Subiendo', 'Uploading'], ok: ['Rebut', 'Recibido', 'Received'], bad: ["No s'ha pogut pujar", 'No se ha podido subir', 'Not uploaded'],
  privacy: ["Només els fem servir per al registre de viatgers i només els veu La Casa Vella. Per consultar-los o demanar que els esborrem, escriviu a info@casavellarural.com.", 'Solo los usamos para el registro de viajeros y solo los ve La Casa Vella. Para consultarlos o pedir que los borremos, escribid a info@casavellarural.com.', 'We only use them for the traveller register and only La Casa Vella sees them. To see them or ask us to delete them, write to info@casavellarural.com.'],
  done: ['Ja ho tenim. Si en falta algun, afegiu-lo aquí mateix.', 'Ya los tenemos. Si falta alguno, añadidlo aquí mismo.', 'We have them. If any is missing, add it here.'],
  already: ['Ja hem rebut documents d\'aquesta reserva. Si en falta algun, afegiu-lo.', 'Ya hemos recibido documentos de esta reserva. Si falta alguno, añadidlo.', 'We already have documents for this booking. If any is missing, add it.'],
  type: ['Només fotos o PDF.', 'Solo fotos o PDF.', 'Only photos or PDF.'], size: ['El fitxer és massa gran.', 'El archivo es demasiado grande.', 'The file is too large.'],
  full: ['Ja hi ha massa fitxers. Escriviu-nos si en falta algun.', 'Ya hay demasiados archivos. Escribidnos si falta alguno.', 'There are too many files already. Write to us if any is missing.'],
  fail: ['Torneu-ho a provar o truqueu-nos al +34 667 40 98 59.', 'Volved a intentarlo o llamadnos al +34 667 40 98 59.', 'Try again or call us on +34 667 40 98 59.'],
};

const CSS = `
@font-face { font-family: "Le Monde Livre"; src: url(/fonts/LeMondeLivre.woff2) format("woff2"); font-weight: 400 600; font-display: swap; }
@font-face { font-family: "Halyard Display"; src: url(/fonts/HalyardDisplay.woff2) format("woff2"); font-weight: 300 700; font-display: swap; }
:root { --ground: #efebe3; --paper: #f7f5f0; --ink: #1a3f20; --text: #26302a; --muted: #5f6a5f; --line: #d6d0c2; --basil: #2e6d2e; --sage: #79a57a; --bad: #a33b2b; --display: "Le Monde Livre", Georgia, serif; --body: "Halyard Display", "Helvetica Neue", Arial, sans-serif; color-scheme: light; }
@media (prefers-color-scheme: dark) { :root { --ground: #141f17; --paper: #1b281e; --ink: #dfe8d6; --text: #e3e0d6; --muted: #a8b2a3; --line: #2f3d31; --basil: #8fbf8c; --sage: #8fbf8c; --bad: #e08a78; color-scheme: dark; } }
* { box-sizing: border-box; }
[hidden] { display: none !important; }
body { margin: 0; background: var(--ground); color: var(--text); font: 300 17px/1.6 var(--body); }
h1, h2 { font-family: var(--display); font-weight: 400; line-height: 1.15; color: var(--ink); margin: 0; }
h1 { font-size: clamp(32px, 5vw, 46px); } h2 { font-size: 26px; } p { margin: 0; } a { color: inherit; }
:focus-visible { outline: 2px solid var(--sage); outline-offset: 3px; }
.wrap { max-width: 760px; margin-inline: auto; padding-inline: max(16px, env(safe-area-inset-left, 0px)); }
header { border-bottom: 1px solid var(--line); }
header .wrap { display: flex; justify-content: space-between; align-items: center; gap: 16px; padding-block: 14px; }
.logo { font: 400 19px/1 var(--display); letter-spacing: .14em; text-transform: uppercase; text-decoration: none; color: var(--ink); }
nav { display: flex; gap: 14px; font-size: 15px; color: var(--muted); } nav a { text-decoration: none; } nav a[aria-current] { color: var(--ink); font-weight: 500; }
main { display: grid; gap: 24px; padding-block: clamp(32px, 6vw, 64px) 96px; }
.facts { display: grid; gap: 2px; color: var(--ink); }
.help { font-size: 14px; color: var(--muted); }
.files { list-style: none; margin: 0; padding: 0; border-top: 1px solid var(--line); }
.files:empty { display: none; }
.files li { display: flex; justify-content: space-between; gap: 16px; padding-block: 10px; border-bottom: 1px solid var(--line); }
.files span:first-child { min-width: 0; overflow-wrap: anywhere; }
.files span:last-child { flex: none; color: var(--muted); }
.btn { justify-self: start; font: 600 11.5px/1 var(--body); letter-spacing: .22em; text-transform: uppercase; padding: 18px 28px; border: 0; background: #2e6d2e; color: #f3efe4; cursor: pointer; }
.btn:disabled { opacity: .6; cursor: progress; }
.note:empty { display: none; }
.note { color: var(--bad); }
`;

// Runs in the page. D: { r, t }
function page(D) {
  const $ = id => document.getElementById(id), input = $('files'), btn = $('pick'), note = $('note');
  btn.addEventListener('click', () => input.click());
  // Photos from a phone are made smaller first (longest side 2400 px); what the browser can't open goes as it is
  async function small(f) {
    if (!f.type.startsWith('image/')) return f;
    try {
      const bmp = await createImageBitmap(f), k = Math.min(1, 2400 / Math.max(bmp.width, bmp.height)), c = document.createElement('canvas');
      c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
      c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
      return await new Promise(ok => c.toBlob(x => ok(x || f), 'image/jpeg', .88));
    } catch (e) { return f; }
  }
  input.addEventListener('change', async () => {
    const list = [...input.files].map(f => {
      const li = document.createElement('li'), name = document.createElement('span'), state = document.createElement('span');
      name.textContent = f.name; li.append(name, state); $('list').append(li);
      return { f, state };
    });
    input.value = ''; btn.disabled = true; note.textContent = ''; $('ok').hidden = true;
    let good = 0;
    // One by one: the first makes the booking's folder
    for (const { f, state } of list) {
      state.textContent = D.t.sending;
      let error = '';
      try {
        const body = await small(f);
        const r = await fetch('/api/guests?r=' + encodeURIComponent(D.r), { method: 'POST', headers: { 'content-type': body.type || 'application/octet-stream' }, body });
        if (!r.ok) error = (await r.json().catch(() => ({}))).error || 'fail';
      } catch (e) { error = 'fail'; }
      state.textContent = error ? D.t.bad : D.t.ok;
      if (error) note.textContent = { doc_type: D.t.type, doc_size: D.t.size, full: D.t.full }[error] || D.t.fail; else good++;
    }
    btn.disabled = false; btn.textContent = D.t.more;
    $('ok').hidden = !good || good < list.length;
  });
}

const shell = (lang, title, body) => `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><meta name="referrer" content="no-referrer"><title>${title}</title><link rel="icon" href="/img/iso-dark.png"><style>${CSS}</style></head><body>${body}</body></html>`;
const reply = (html, status = 200) => new Response(html, { status, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'referrer-policy': 'no-referrer', 'x-robots-tag': 'noindex', 'x-frame-options': 'DENY' } });

export async function onRequestGet({ request, env }) {
  const u = new URL(request.url), r = u.searchParams.get('r') || '';
  const hit = await fromLink(env, r).catch(() => null);
  const asked = u.searchParams.get('lang');
  const lang = ['ca', 'es', 'en'].includes(asked) ? asked : hit ? langOf(await languageOf(env, hit.ev.extendedProperties?.private || {})) : 'ca';
  const i = ['ca', 'es', 'en'].indexOf(lang), t = k => T[k][i];
  const head = `<header><div class="wrap"><a class="logo" href="/">La Casa Vella</a><nav>${[['ca', 'Català'], ['es', 'Castellano'], ['en', 'English']].map(([l, name]) => `<a href="?r=${encodeURIComponent(r)}&amp;lang=${l}" lang="${l}"${l === lang ? ' aria-current="true"' : ''}>${name}</a>`).join('')}</nav></div></header>`;
  if (!hit) return reply(shell(lang, t('gone'), `${head}<main class="wrap"><h1>${t('gone')}</h1><p>${t('goneText')} <a href="mailto:info@casavellarural.com">info@casavellarural.com</a></p></main>`), 404);

  const { b } = hit, C = (await content(env))[b.stay];
  const when = d => new Date(d + 'T12:00:00Z').toLocaleDateString({ ca: 'ca-ES', es: 'es-ES', en: 'en-GB' }[lang], { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
  const D = { r, t: Object.fromEntries(['more', 'sending', 'ok', 'bad', 'type', 'size', 'full', 'fail'].map(k => [k, t(k)])) };
  return reply(shell(lang, t('title'), `${head}<main class="wrap"><h1>${t('title')}</h1>
<div class="facts"><span>${esc(C.name || STAYS[b.stay].name)}</span><span>${when(b.first)}</span><span>${when(b.until)}</span></div>
<p>${t('why')}</p><p>${t('or')}</p>${b.docs ? `<p>${t('already')}</p>` : ''}
<ul class="files" id="list" aria-live="polite"></ul><p id="ok" role="status" hidden>${t('done')}</p><p class="note" id="note" role="alert"></p>
<button type="button" class="btn" id="pick">${t('pick')}</button><input type="file" id="files" multiple accept="image/*,application/pdf" hidden>
<p class="help">${t('formats')} ${t('privacy')}</p></main><script>(${page})(${JSON.stringify(D).replace(/</g, '\\u003c')})</script>`));
}
