// GET /registre?r=<stay>.<event id>.<code>&lang=es   The page the guest reaches from the email (lib/guests.js) to fill in the
// travellers' details. Drawn here and not by build.py: it depends on the booking, and nobody else should find it.
// It carries no analytics, and the address (which holds the code) is never sent to other sites.
import { STAYS } from '../lib/booking.js';
import { content } from '../lib/stays.js';
import { esc, langOf } from '../lib/email.js';
import { languageOf } from '../lib/review-requests.js';
import { fromLink } from '../lib/guests.js';

const COUNTRIES = 'AF AX AL DZ AS AD AO AI AG AR AM AW AU AT AZ BS BH BD BB BY BE BZ BJ BM BT BO BQ BA BW BR IO BN BG BF BI CV KH CM CA KY CF TD CL CN CX CC CO KM CG CD CK CR CI HR CU CW CY CZ DK DJ DM DO EC EG SV GQ ER EE SZ ET FK FO FJ FI FR GF PF GA GM GE DE GH GI GR GL GD GP GU GT GG GN GW GY HT VA HN HK HU IS IN ID IR IQ IE IM IL IT JM JP JE JO KZ KE KI KP KR KW KG LA LV LB LS LR LY LI LT LU MO MG MW MY MV ML MT MH MQ MR MU YT MX FM MD MC MN ME MS MA MZ MM NA NR NP NL NC NZ NI NE NG NU NF MK MP NO OM PK PW PS PA PG PY PE PH PN PL PT PR QA RE RO RU RW BL SH KN LC MF PM VC WS SM ST SA SN RS SC SL SG SX SK SI SB SO ZA SS ES LK SD SR SJ SE CH SY TW TJ TZ TH TL TG TK TO TT TN TR TM TC TV UG UA AE GB US UY UZ VU VE VN VG VI WF YE ZM ZW XK'.split(' ');

const T = {
  title: ['Dades dels viatgers', 'Datos de los viajeros', 'Traveller details'],
  why: ["La llei ens obliga a comunicar als Mossos d'Esquadra qui s'allotja a casa. Ompliu les dades de cada persona tal com surten al seu DNI o passaport.", "La ley nos obliga a comunicar a los Mossos d'Esquadra quién se aloja en casa. Rellenad los datos de cada persona tal como aparecen en su DNI o pasaporte.", "Spanish law requires us to tell the Catalan police (Mossos d'Esquadra) who is staying. Fill in each person's details as they appear on their ID card or passport."],
  gone: ['Aquest enllaç no funciona', 'Este enlace no funciona', "This link doesn't work"],
  goneText: ["Pot ser que l'estada ja hagi passat o que s'hagi cancel·lat. Escriviu-nos i us n'enviarem un altre:", 'Puede que la estancia ya haya pasado o que se haya cancelado. Escribidnos y os enviaremos otro:', 'The stay may be over or cancelled. Write to us and we will send you another one:'],
  who: ['Viatger', 'Viajero', 'Traveller'], add: ['Afegeix un viatger', 'Añade un viajero', 'Add a traveller'], remove: ['Treu', 'Quitar', 'Remove'],
  name: ['Nom', 'Nombre', 'First name'], surname: ['Primer cognom', 'Primer apellido', 'Surname'], surname2: ['Segon cognom', 'Segundo apellido', 'Second surname (if any)'],
  sex: ['Sexe', 'Sexo', 'Sex'], birth: ['Data de naixement', 'Fecha de nacimiento', 'Date of birth'], nation: ['Nacionalitat', 'Nacionalidad', 'Nationality'],
  doc: ['Document', 'Documento', 'Document'], number: ['Número del document', 'Número del documento', 'Document number'], support: ['Número de suport', 'Número de soporte', 'Support number'],
  supportHelp: ['Nou caràcters. Al DNI, on posa IDESP o NUM SOPORT; al NIE, comença per E.', 'Nueve caracteres. En el DNI, donde pone IDESP o NUM SOPORT; en el NIE, empieza por E.', 'Nine characters. On a Spanish ID card, next to IDESP or NUM SOPORT; on a NIE card, it starts with E.'],
  minor: ['Els menors de 14 anys poden deixar el document en blanc.', 'Los menores de 14 años pueden dejar el documento en blanco.', 'Children under 14 can leave the document blank.'],
  kin: ['Parentesc amb un adult de la reserva', 'Parentesco con un adulto de la reserva', 'Relationship to an adult in the booking'],
  same: ['Mateix contacte i adreça que el primer viatger', 'Mismo contacto y dirección que el primer viajero', 'Same contact and address as the first traveller'],
  phone: ['Telèfon', 'Teléfono', 'Phone'], email: ['Correu electrònic', 'Correo electrónico', 'Email'], address: ['Adreça', 'Dirección', 'Home address'], postal: ['Codi postal', 'Código postal', 'Postcode'],
  city: ['Municipi', 'Municipio', 'Town or city'], province: ['Província', 'Provincia', 'Province'], country: ['País', 'País', 'Country'],
  choose: ['Tria', 'Elige', 'Choose'], send: ['Envia les dades', 'Enviar los datos', 'Send the details'],
  privacy: ["Fem servir aquestes dades només per al registre de viatgers (Reial decret 933/2021). Les guardem tres anys, com demana la llei, i després s'esborren. Per consultar-les o corregir-les, escriviu a info@casavellarural.com.", 'Usamos estos datos solo para el registro de viajeros (Real Decreto 933/2021). Los guardamos tres años, como pide la ley, y después se borran. Para consultarlos o corregirlos, escribid a info@casavellarural.com.', 'We use these details only for the traveller register (Royal Decree 933/2021). We keep them for three years, as the law requires, and then they are deleted. To see or correct them, write to info@casavellarural.com.'],
  done: ['Dades rebudes', 'Datos recibidos', 'Details received'],
  doneText: ['Gràcies. Porteu els documents el dia que arribeu: els mirarem un moment per comprovar les dades. Si heu de corregir alguna cosa, torneu a obrir l\'enllaç del correu i ompliu-les de nou.', 'Gracias. Traed los documentos el día que lleguéis: los miraremos un momento para comprobar los datos. Si tenéis que corregir algo, volved a abrir el enlace del correo y rellenadlos de nuevo.', 'Thank you. Bring the documents on the day you arrive: we will look at them briefly to check the details. If you need to correct something, open the link in the email again and fill them in once more.'],
  already: ['Ja tenim les vostres dades. Si les torneu a enviar, substituiran les anteriors.', 'Ya tenemos vuestros datos. Si los volvéis a enviar, sustituirán a los anteriores.', 'We already have your details. If you send them again, they will replace the earlier ones.'],
  bad: ['Reviseu els camps marcats.', 'Revisad los campos marcados.', 'Check the marked fields.'],
  adult: ['Hi ha d\'haver almenys un adult.', 'Tiene que haber al menos un adulto.', 'There must be at least one adult.'],
  fail: ['No s\'han pogut enviar. Torneu-ho a provar o truqueu-nos al +34 667 40 98 59.', 'No se han podido enviar. Volved a intentarlo o llamadnos al +34 667 40 98 59.', 'They could not be sent. Try again or call us on +34 667 40 98 59.'],
};
const OPTIONS = {
  sex: { F: ['Dona', 'Mujer', 'Female'], M: ['Home', 'Hombre', 'Male'], X: ['Altres', 'Otros', 'Other'] },
  doc: { DNI: ['DNI', 'DNI', 'Spanish ID card (DNI)'], NIE: ['NIE', 'NIE', 'Spanish foreigner number (NIE)'], PAS: ['Passaport', 'Pasaporte', 'Passport'] },
  kin: { child: ['Fill o filla', 'Hijo o hija', 'Son or daughter'], grandchild: ['Net o neta', 'Nieto o nieta', 'Grandchild'], sibling: ['Germà o germana', 'Hermano o hermana', 'Brother or sister'], nephew: ['Nebot o neboda', 'Sobrino o sobrina', 'Nephew or niece'], ward: ['Tutelat o tutelada', 'Tutelado o tutelada', 'Ward (legal guardian)'], other: ['Altres', 'Otros', 'Other'] },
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
.facts { display: flex; flex-wrap: wrap; gap: 4px 28px; color: var(--ink); }
form, .person { display: grid; gap: 24px; min-width: 0; }
.person { border: 0; border-top: 1px solid var(--line); margin: 0; padding: 28px 0 0; }
.top { display: flex; justify-content: space-between; align-items: baseline; gap: 16px; }
.two { display: grid; grid-template-columns: 1fr 1fr; gap: 24px; }
@media (max-width: 560px) { .two { grid-template-columns: 1fr; } }
.row { display: grid; gap: 2px; min-width: 0; align-content: start; }
.row label { font-size: 15px; color: var(--muted); }
.row input, .row select { width: 100%; min-height: 46px; border: 0; border-bottom: 1px solid var(--line); border-radius: 0; background: var(--ground); font: 300 17px var(--body); color: var(--text); padding: 8px 0; }
.row input:focus, .row select:focus { outline: 0; border-bottom-color: var(--basil); }
[aria-invalid="true"] { border-bottom-color: var(--bad) !important; }
.help { font-size: 14px; color: var(--muted); }
.check { display: flex; gap: 12px; align-items: center; cursor: pointer; } .check input { width: 20px; height: 20px; accent-color: var(--basil); }
.plain { border: 0; background: none; padding: 6px 0; font: 400 16px var(--body); color: var(--basil); text-decoration: underline; text-underline-offset: 3px; cursor: pointer; justify-self: start; }
.btn { justify-self: start; font: 600 11.5px/1 var(--body); letter-spacing: .22em; text-transform: uppercase; padding: 18px 28px; border: 0; background: #2e6d2e; color: #f3efe4; cursor: pointer; }
.btn:disabled { opacity: .6; cursor: progress; }
.note { min-height: 1.6em; color: var(--bad); }
`;

// Runs in the page. D: { r, lang, guests, max, first, name, email, phone, t, bad }
function page(D) {
  const $ = id => document.getElementById(id), box = $('people'), tpl = $('person'), form = $('form'), note = $('note');
  const all = () => [...box.children], f = (p, k) => p.querySelector(`[data-k="${k}"]`);
  let n = 0;
  const age = birth => +D.first.slice(0, 4) - +birth.slice(0, 4) - (D.first.slice(5) < birth.slice(5) ? 1 : 0);
  // Which fields this person needs: the support number only on Spanish documents, the relationship only for minors…
  function fit(p) {
    const birth = f(p, 'birth').value, years = /^(19|20)\d\d-/.test(birth) ? age(birth) : 99, doc = f(p, 'doc').value;
    f(p, 'kin').closest('.row').hidden = years >= 18;
    p.querySelector('.minor').hidden = years >= 14;
    f(p, 'support').closest('.row').hidden = doc === 'PAS';
    f(p, 'province').closest('.row').hidden = f(p, 'country').value !== 'ES';
    const same = p.querySelector('.same');
    p.querySelector('.contact').hidden = !same.closest('label').hidden && same.checked;
  }
  function number() {
    all().forEach((p, i) => { p.querySelector('h2').textContent = `${D.t.who} ${i + 1}`; p.querySelector('.remove').hidden = all().length === 1; p.querySelector('.same').closest('label').hidden = i === 0; fit(p); });
    $('add').hidden = all().length >= D.max;
  }
  function add() {
    const p = tpl.content.firstElementChild.cloneNode(true), id = n++;
    p.querySelectorAll('[data-k]').forEach(x => { x.id = `${x.dataset.k}${id}`; x.closest('.row').querySelector('label').htmlFor = x.id; });
    p.addEventListener('input', e => { e.target.removeAttribute('aria-invalid'); fit(p); });
    p.querySelector('.remove').addEventListener('click', () => { p.remove(); number(); });
    box.append(p); number();
    return p;
  }
  for (let i = 0; i < D.guests; i++) add();
  $('add').addEventListener('click', () => add().querySelector('input').focus());

  const CONTACT = ['phone', 'email', 'address', 'postal', 'city', 'province', 'country'];
  form.addEventListener('submit', async e => {
    e.preventDefault();
    note.textContent = '';
    form.querySelectorAll('[aria-invalid]').forEach(x => x.removeAttribute('aria-invalid'));
    const read = p => Object.fromEntries([...p.querySelectorAll('[data-k]')].map(x => [x.dataset.k, x.value]));
    const list = all().map(read);
    all().forEach((p, i) => { if (i && p.querySelector('.same').checked) CONTACT.forEach(k => { list[i][k] = list[0][k]; }); });
    const btn = $('send'); btn.disabled = true;
    try {
      const r = await fetch('/api/guests', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ r: D.r, people: list }) });
      const d = await r.json().catch(() => ({}));
      if (r.ok) { $('fill').hidden = true; $('done').hidden = false; $('done').querySelector('h1').focus(); scrollTo(0, 0); return; }
      if (d.error === 'fields') {
        let to = null;
        for (const w of d.wrong) for (const k of w.fields) {
          const p = all()[w.i], x = f(p, k);
          // A wrong address that comes from the first traveller is marked there
          if (x.closest('[hidden]')) continue;
          x.setAttribute('aria-invalid', 'true');
          if (!to || x.compareDocumentPosition(to) & Node.DOCUMENT_POSITION_FOLLOWING) to = x;
        }
        note.textContent = D.t.bad; if (to) to.focus();
      } else note.textContent = d.error === 'adult' ? D.t.adult : D.t.fail;
    } catch (err) { note.textContent = D.t.fail; }
    finally { btn.disabled = false; }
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

  const { b } = hit, C = (await content(env))[b.stay], max = Math.max(C.max, b.guests || 0);
  let names; try { names = new Intl.DisplayNames(lang, { type: 'region' }); } catch (e) {}
  const land = c => { try { return names?.of(c) || c; } catch (e) { return c; } };
  const lands = COUNTRIES.map(c => [c, land(c)]).sort((x, y) => x[1].localeCompare(y[1], lang)).map(([c, name]) => `<option value="${c}">${esc(name)}</option>`).join('');
  const when = d => new Date(d + 'T12:00:00Z').toLocaleDateString({ ca: 'ca-ES', es: 'es-ES', en: 'en-GB' }[lang], { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
  const input = (k, extra = '', help = '') => `<div class="row"><label>${t(k)}</label><input data-k="${k}" ${extra}>${help ? `<p class="help">${help}</p>` : ''}</div>`;
  const select = (k, options, value = '') => `<div class="row"><label>${t(k)}</label><select data-k="${k}">${value ? '' : `<option value="">${t('choose')}</option>`}${value ? options.replace(`value="${value}"`, `value="${value}" selected`) : options}</select></div>`;
  const opts = k => Object.entries(OPTIONS[k]).map(([v, names]) => `<option value="${v}">${names[i]}</option>`).join('');
  const person = `<fieldset class="person"><div class="top"><h2></h2><button type="button" class="plain remove">${t('remove')}</button></div>
<div class="row"><label>${t('name')}</label><input data-k="name" maxlength="80" autocomplete="off"></div>
<div class="two">${input('surname', 'maxlength="80" autocomplete="off"')}${input('surname2', 'maxlength="80" autocomplete="off"')}</div>
<div class="two">${input('birth', `type="date" min="1900-01-01" max="${b.first}"`)}${select('sex', opts('sex'))}</div>
<div class="two">${select('nation', lands)}${select('doc', opts('doc'), 'DNI')}</div>
<div class="two">${input('number', 'maxlength="24" autocomplete="off" autocapitalize="characters" spellcheck="false"')}${input('support', 'maxlength="14" autocomplete="off" autocapitalize="characters" spellcheck="false"', t('supportHelp'))}</div>
<p class="help minor" hidden>${t('minor')}</p>
${select('kin', opts('kin'))}
<label class="check"><input type="checkbox" class="same" checked><span>${t('same')}</span></label>
<div class="contact" style="display:grid;gap:24px"><div class="two">${input('phone', 'type="tel" maxlength="40"')}${input('email', 'type="email" maxlength="120"')}</div>
${input('address', 'maxlength="160"')}
<div class="two">${input('postal', 'maxlength="12"')}${input('city', 'maxlength="80"')}</div>
<div class="two">${select('country', lands, 'ES')}${input('province', 'maxlength="80"')}</div></div></fieldset>`;
  const D = { r, guests: Math.min(Math.max(b.guests || 1, 1), max), max, first: b.first, t: { who: t('who'), bad: t('bad'), adult: t('adult'), fail: t('fail') } };
  return reply(shell(lang, t('title'), `${head}<main class="wrap"><div id="fill" style="display:grid;gap:24px"><h1>${t('title')}</h1>
<div class="facts"><span>${esc(C.name || STAYS[b.stay].name)}</span><span>${when(b.first)}</span><span>${when(b.until)}</span></div>
<p>${t('why')}</p>${b.formDone ? `<p>${t('already')}</p>` : ''}
<form id="form" novalidate><div id="people" style="display:grid;gap:36px"></div><button type="button" class="plain" id="add">${t('add')}</button>
<p class="help">${t('privacy')}</p><button class="btn" id="send">${t('send')}</button><p class="note" id="note" role="alert"></p></form></div>
<div id="done" hidden style="display:grid;gap:18px"><h1 tabindex="-1">${t('done')}</h1><p>${t('doneText')}</p></div></main>
<template id="person">${person}</template><script>(${page})(${JSON.stringify(D).replace(/</g, '\\u003c')})</script>`));
}
