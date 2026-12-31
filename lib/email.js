// Branded emails sent through Resend: contact form, booking confirmation and restaurant tables.
// The guest's emails go in the language they used on the web (ca, es, en); the house's stay in Catalan.
// Colours and type follow the brand book (Verd fosc, Cava, Verd alfàbrega, Le Monde Livre / Halyard).
// Email clients ignore web fonts more often than not, so each family falls back to a close system font.
import { STAYS, euros } from './booking.js';

export const HOUSE = 'info@casavellarural.com';
const PHONE = '+34 667 40 98 59';
const WHATSAPP = 'https://wa.me/34667409859';
const ADDRESS = ['Carrer Munné Orpí, 23', '08784 El Bedorc (Barcelona)'];
const MAPS = 'https://www.google.com/maps/search/?api=1&query=La+Casa+Vella+El+Bedorc&query_place_id=ChIJK6vlrrVlpBIRBAeTHj5ufvE';

const C = { deep: '#1a3f20', ground: '#efebe3', paper: '#f7f5f0', line: '#d6d0c2', text: '#26302a', muted: '#5f6a5f', basil: '#2e6d2e', sage: '#79a57a', onDeep: '#f3efe4' };
const SERIF = "'Le Monde Livre', Georgia, 'Times New Roman', serif";
const SANS = "'Halyard Display', 'Helvetica Neue', Helvetica, Arial, sans-serif";

export const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const site = env => (env.SITE_URL || 'https://casavellarural.com').replace(/\/$/, '');
const LANGS = ['ca', 'es', 'en'];
export const langOf = l => LANGS.includes(l) ? l : 'ca';
const tr = (lang, ca, es, en) => lang === 'es' ? es : lang === 'en' ? en : ca;
const LANG_NAME = { es: 'castellà', en: 'anglès' };
const day = (d, lang = 'ca') => new Date(d + 'T12:00:00Z').toLocaleDateString(tr(lang, 'ca-ES', 'es-ES', 'en-GB'), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
// The arrival times the booking page offers, kept in Catalan (Maite shows them), for the guest's own email
const ARRIVAL = {
  'Abans de les 16 h': ['Antes de las 16 h', 'Before 4 pm'], 'Entre les 16 i les 18 h': ['Entre las 16 y las 18 h', '4 to 6 pm'],
  'Entre les 18 i les 20 h': ['Entre las 18 y las 20 h', '6 to 8 pm'], 'Entre les 20 i les 22 h': ['Entre las 20 y las 22 h', '8 to 10 pm'],
  'Més tard de les 22 h': ['Más tarde de las 22 h', 'After 10 pm'],
};
const arrivalIn = (a, lang) => ARRIVAL[a] ? tr(lang, a, ...ARRIVAL[a]) : a;

// ---------- Building blocks ----------
const label = t => `<div style="font:600 11px/1.4 ${SANS};letter-spacing:.24em;text-transform:uppercase;color:${C.basil};margin:0 0 10px">${t}</div>`;
const h1 = t => `<h1 style="font:400 30px/1.15 ${SERIF};color:${C.deep};margin:0 0 6px">${t}</h1>`;
const script = t => `<div style="font:italic 400 20px/1.3 ${SERIF};color:${C.basil};margin:0 0 22px">${t}</div>`;
const p = t => `<p style="font:300 16px/1.7 ${SANS};color:${C.text};margin:0 0 16px">${t}</p>`;
const button = (href, t) => `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:8px 0 4px"><tr><td style="background:${C.deep}"><a href="${href}" style="display:inline-block;padding:14px 24px;font:600 11.5px/1 ${SANS};letter-spacing:.22em;text-transform:uppercase;color:${C.onDeep};text-decoration:none">${t}</a></td></tr></table>`;
const rows = list => `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-top:1px solid ${C.line};margin:6px 0 24px">${list.filter(Boolean).map(([k, v, strong]) =>
  `<tr><td style="padding:12px 12px 12px 0;border-bottom:1px solid ${C.line};font:600 11px/1.5 ${SANS};letter-spacing:.18em;text-transform:uppercase;color:${C.muted};vertical-align:top;white-space:nowrap">${k}</td>` +
  `<td align="right" style="padding:12px 0;border-bottom:1px solid ${C.line};font:${strong ? `400 22px/1.3 ${SERIF};color:${C.deep}` : `300 15px/1.5 ${SANS};color:${C.text}`}">${v}</td></tr>`).join('')}</table>`;

function layout(env, { preheader, body, image, lang = 'ca' }) {
  const s = site(env);
  return `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light only"><title>La Casa Vella</title></head>
<body style="margin:0;padding:0;background:${C.ground}">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${esc(preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.ground}"><tr><td align="center" style="padding:28px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px">
  <tr><td align="center" style="background:${C.deep};padding:30px 24px 26px"><a href="${s}/"><img src="${s}/img/logo-light.png" width="96" height="112" alt="La Casa Vella, 1898, El Bedorc" style="display:block;border:0;width:96px;height:auto"></a></td></tr>
  ${image ? `<tr><td style="background:${C.paper};padding:0"><img src="${s}/img/${image}" width="600" alt="" style="display:block;width:100%;height:auto;max-height:340px;object-fit:cover;border:0"></td></tr>` : ''}
  <tr><td style="background:${C.paper};padding:36px 32px 24px">${body}</td></tr>
  <tr><td style="background:${C.deep};padding:26px 32px;font:300 13.5px/1.7 ${SANS};color:${C.onDeep}">
    <div style="font:600 11px/1.4 ${SANS};letter-spacing:.24em;text-transform:uppercase;color:${C.sage};margin-bottom:8px">La Casa Vella</div>
    <a href="${MAPS}" style="color:${C.onDeep};text-decoration:none">${ADDRESS.join('<br>')}</a><br>
    <a href="tel:+34667409859" style="color:${C.onDeep};text-decoration:none">${PHONE}</a> (${tr(lang, 'també per', 'también por', 'also on')} <a href="${WHATSAPP}" style="color:${C.onDeep}">WhatsApp</a>)<br>
    <a href="mailto:${HOUSE}" style="color:${C.onDeep}">${HOUSE}</a><br>
    <a href="${s}/" style="color:${C.onDeep}">casavellarural.com</a>
  </td></tr>
</table></td></tr></table></body></html>`;
}

const textFooter = `\n\n--\nLa Casa Vella\n${ADDRESS.join(', ')}\n${PHONE}\n${HOUSE}`;
// For the house: which language to answer the guest in, when it isn't Catalan
const langNote = lang => LANG_NAME[lang] ? p(`L'hoste ha fet servir la web en ${LANG_NAME[lang]}.`) : '';

// ---------- Sending ----------
export async function send(env, { to, subject, html, text, replyTo }) {
  if (!env.RESEND_API_KEY) return false;
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: env.CONTACT_FROM || `La Casa Vella <${HOUSE}>`, to: [].concat(to), reply_to: replyTo || HOUSE, subject, html, text }),
  });
  return r.ok;
}

// ---------- Contact form ----------
// To the house: the message, with the guest as reply-to.
export function contactNotice(env, { name, email, message, lang }) {
  const body = label('Missatge de la web') + h1(esc(name)) + script(`<a href="mailto:${esc(email)}" style="color:${C.basil}">${esc(email)}</a>`) +
    `<div style="border-left:3px solid ${C.sage};padding:4px 0 4px 18px;margin:0 0 24px;font:300 16px/1.7 ${SANS};color:${C.text};white-space:pre-wrap">${esc(message || '(sense missatge)')}</div>` +
    langNote(lang) + p(`Respon aquest correu i li arribarà directament a ${esc(name)}.`);
  return { to: env.CONTACT_TO || HOUSE, replyTo: email, subject: `Missatge de la web: ${name}`,
    html: layout(env, { preheader: (message || '').slice(0, 120), body }), text: `${name} <${email}>\n\n${message || '(sense missatge)'}` };
}

// To the guest: we got it, here is a copy.
export function contactReply(env, { name, email, message, lang }) {
  lang = langOf(lang);
  const t = (...a) => tr(lang, ...a), first = esc(name.split(/\s+/)[0]);
  const got = t('Hem rebut el teu missatge', 'Hemos recibido tu mensaje', "We've received your message");
  const line = t("Hem rebut el teu missatge i et respondrem tan aviat com puguem. Si és urgent, truca'ns o escriu-nos per WhatsApp.", 'Hemos recibido tu mensaje y te responderemos lo antes posible. Si es urgente, llámanos o escríbenos por WhatsApp.', "We've received your message and will reply as soon as we can. If it's urgent, call us or message us on WhatsApp.");
  const body = label(got) + h1(t(`Gràcies, ${first}`, `Gracias, ${first}`, `Thank you, ${first}`)) + script(t("t'escrivim aviat", 'te escribimos pronto', "we'll write soon")) +
    p(line) +
    (message ? label(t('El teu missatge', 'Tu mensaje', 'Your message')) + `<div style="border-left:3px solid ${C.sage};padding:4px 0 4px 18px;margin:0 0 24px;font:300 15px/1.7 ${SANS};color:${C.muted};white-space:pre-wrap">${esc(message)}</div>` : '') +
    button(WHATSAPP, t('Escriu-nos per WhatsApp', 'Escríbenos por WhatsApp', 'Message us on WhatsApp'));
  return { to: email, subject: got,
    html: layout(env, { preheader: t('Et respondrem aviat.', 'Te responderemos pronto.', "We'll reply soon."), body, image: 'montserrat-vinyes.jpg', lang }),
    text: `${t('Hola', 'Hola', 'Hello')} ${name.split(/\s+/)[0]},\n\n${line.replace(/\.$/, '')} (${PHONE}).${message ? `\n\n${t('El teu missatge', 'Tu mensaje', 'Your message')}:\n${message}` : ''}${textFooter}` };
}

// ---------- Booking ----------
// m: Stripe session metadata (stay, checkin, checkout, nights, guests, name, email, phone, arrival, notes)
// times: { checkin, checkout } hours from Maite's rules, shown next to the dates when given
// The stay as the guest reads it: name, and "of the …" with the article each language needs
const STAY_IN = {
  'montserrat': { ca: ["l'Apartament Montserrat"], es: ['Apartamento Montserrat', 'del Apartamento Montserrat'], en: ['Montserrat apartment', 'the Montserrat apartment'] },
  'la-pineda': { ca: ["l'Apartament La Pineda"], es: ['Apartamento La Pineda', 'del Apartamento La Pineda'], en: ['La Pineda apartment', 'the La Pineda apartment'] },
  'les-vinyes': { ca: ["l'Habitació Les Vinyes"], es: ['Habitación Les Vinyes', 'de la Habitación Les Vinyes'], en: ['Les Vinyes room', 'the Les Vinyes room'] },
  'figarot': { ca: ["l'Habitació Figarot"], es: ['Habitación Figarot', 'de la Habitación Figarot'], en: ['Figarot room', 'the Figarot room'] },
};
const stayName = (stay, lang) => lang === 'ca' || !STAY_IN[stay] ? STAYS[stay].name : STAY_IN[stay][lang][0];
// lang: the guest's language for their own email; the house's notice is always Catalan
const money = (cents, lang) => lang === 'en' ? '€' + (cents / 100).toLocaleString('en-GB', { minimumFractionDigits: cents % 100 ? 2 : 0, maximumFractionDigits: 2 }) : euros(cents);
const stayLine = (n, g, lang) => `${n} ${n === 1 ? tr(lang, 'nit', 'noche', 'night') : tr(lang, 'nits', 'noches', 'nights')}, ${g} ${g === 1 ? tr(lang, 'persona', 'persona', 'guest') : tr(lang, 'persones', 'personas', 'guests')}`;
function bookingRows(m, amount, paidLabel, times = {}, lang = 'ca') {
  const t = (...a) => tr(lang, ...a);
  return rows([
    [t('Allotjament', 'Alojamiento', 'Stay'), esc(stayName(m.stay, lang))],
    ['Check-in', day(m.checkin, lang) + (times.checkin ? `<br>${t('a partir de les', 'a partir de las', 'from')} ${esc(times.checkin)}` : '')],
    ['Check-out', day(m.checkout, lang) + (times.checkout ? `<br>${t('abans de les', 'antes de las', 'by')} ${esc(times.checkout)}` : '')],
    [t('Estada', 'Estancia', 'Length'), stayLine(+m.nights, +m.guests, lang)],
    m.arrival && m.arrival !== 'Encara no ho sé' && [t("Hora d'arribada", 'Hora de llegada', 'Arrival'), esc(arrivalIn(m.arrival, lang))],
    m.notes && [t('A destacar', 'Comentarios', 'Notes'), esc(m.notes)],
    [paidLabel, money(amount, lang), true],
  ]);
}

// To the guest once the payment is complete. pending: bank payment still clearing.
// extra: { checkin, checkout, policy } check-in/out hours and the cancellation policy text the guest accepted (in m.lang)
export function bookingConfirmation(env, m, amount, pending = false, extra = {}) {
  const lang = langOf(m.lang), t = (...a) => tr(lang, ...a);
  const firstRaw = String(m.name || '').split(/\s+/)[0], first = esc(firstRaw);
  const names = STAY_IN[m.stay] || {}, stay = stayName(m.stay, lang);
  const ofStay = lang === 'ca' ? `de ${(names.ca || [STAYS[m.stay].name])[0]}` : lang === 'es' ? names.es[1] : names.en[1];
  const intro = pending
    ? t(`Hem rebut la teva reserva ${ofStay}. El banc encara ha de confirmar el pagament; quan arribi, et tornarem a escriure i les dates quedaran confirmades.`,
        `Hemos recibido tu reserva ${ofStay}. El banco todavía tiene que confirmar el pago; cuando llegue, te volveremos a escribir y las fechas quedarán confirmadas.`,
        `We've received your booking for ${ofStay}. The bank still has to confirm the payment; when it does, we'll write again and the dates will be confirmed.`)
    : t(`La teva reserva ${ofStay} està confirmada. Uns dies abans del check-in t'escriurem amb tot el que necessites per arribar al Bedorc.`,
        `Tu reserva ${ofStay} está confirmada. Unos días antes del check-in te escribiremos con todo lo que necesitas para llegar a El Bedorc.`,
        `Your booking for ${ofStay} is confirmed. A few days before check-in we'll write with everything you need to get to El Bedorc.`);
  const paid = pending ? t('Import', 'Importe', 'Amount') : t('Pagat', 'Pagado', 'Paid');
  const body = label(pending ? t('Reserva rebuda', 'Reserva recibida', 'Booking received') : t('Reserva confirmada', 'Reserva confirmada', 'Booking confirmed')) +
    h1(pending ? t(`Gràcies, ${first}`, `Gracias, ${first}`, `Thank you, ${first}`) : t(`Ja us esperem a casa, ${first}`, `Ya os esperamos en casa, ${first}`, `We look forward to having you, ${first}`)) +
    script(pending ? t('només falta el banc', 'solo falta el banco', 'just waiting on the bank') : t('fins ben aviat', 'hasta muy pronto', 'see you soon')) +
    p(esc(intro)) +
    bookingRows(m, amount, paid, extra, lang) +
    (extra.policy ? label(t('Cancel·lació', 'Cancelación', 'Cancellation')) + p(esc(extra.policy)) : '') +
    label(t('On som', 'Dónde estamos', 'Where we are')) + p(`<a href="${MAPS}" style="color:${C.deep}">${ADDRESS.join('<br>')}</a>`) +
    button(MAPS, t('Com arribar', 'Cómo llegar', 'Directions')) +
    `<div style="height:18px"></div>` +
    p(t(`Per a qualsevol canvi o pregunta, respon aquest correu, truca'ns al <a href="tel:+34667409859" style="color:${C.deep}">${PHONE}</a> o escriu-nos per <a href="${WHATSAPP}" style="color:${C.deep}">WhatsApp</a>.`,
        `Para cualquier cambio o pregunta, responde a este correo, llámanos al <a href="tel:+34667409859" style="color:${C.deep}">${PHONE}</a> o escríbenos por <a href="${WHATSAPP}" style="color:${C.deep}">WhatsApp</a>.`,
        `For any change or question, reply to this email, call us on <a href="tel:+34667409859" style="color:${C.deep}">${PHONE}</a> or message us on <a href="${WHATSAPP}" style="color:${C.deep}">WhatsApp</a>.`));
  const text = `${t('Hola', 'Hola', 'Hello')} ${firstRaw},\n\n` + intro.split('. ')[0] + '.' +
    `\n\nCheck-in: ${day(m.checkin, lang)}${extra.checkin ? `, ${t('a partir de les', 'a partir de las', 'from')} ${extra.checkin}` : ''}\nCheck-out: ${day(m.checkout, lang)}${extra.checkout ? `, ${t('abans de les', 'antes de las', 'by')} ${extra.checkout}` : ''}\n${stayLine(+m.nights, +m.guests, lang)}\n${paid}: ${money(amount, lang)}` +
    `${extra.policy ? `\n\n${t('Cancel·lació', 'Cancelación', 'Cancellation')}: ${extra.policy}` : ''}\n\n${t('On som', 'Dónde estamos', 'Where we are')}: ${ADDRESS.join(', ')}\n${MAPS}${textFooter}`;
  const subject = pending ? t(`Reserva rebuda: ${stay}`, `Reserva recibida: ${stay}`, `Booking received: ${stay}`) : t(`Reserva confirmada: ${stay}`, `Reserva confirmada: ${stay}`, `Booking confirmed: ${stay}`);
  const pre = t(`${stay}, del ${day(m.checkin)} al ${day(m.checkout)}.`, `${stay}, del ${day(m.checkin, lang)} al ${day(m.checkout, lang)}.`, `${stay}, ${day(m.checkin, lang)} to ${day(m.checkout, lang)}.`);
  return { to: m.email, subject, html: layout(env, { preheader: pre, body, image: 'hero-vinyes-cel.jpg', lang }), text };
}

// To the house: a new booking has come in (the calendar already has it).
export function bookingNotice(env, m, amount, pending = false) {
  const stay = STAYS[m.stay].name;
  const body = label(pending ? 'Reserva pendent del banc' : 'Nova reserva a la web') + h1(esc(stay)) + script(esc(m.name || '')) +
    bookingRows(m, amount, pending ? 'Import' : 'Pagat') +
    rows([['Correu', `<a href="mailto:${esc(m.email)}" style="color:${C.deep}">${esc(m.email)}</a>`], m.phone && ['Telèfon', `<a href="tel:${esc(m.phone.replace(/\s/g, ''))}" style="color:${C.deep}">${esc(m.phone)}</a>`]]) +
    langNote(m.lang) + p('Ja és al calendari de l\'allotjament. Respon aquest correu per escriure a l\'hoste.');
  return { to: env.CONTACT_TO || HOUSE, replyTo: m.email, subject: `${pending ? 'Reserva pendent' : 'Nova reserva'}: ${stay}, ${m.checkin} – ${m.checkout} (${m.name})`,
    html: layout(env, { preheader: `${m.name}, ${m.nights} nits, ${euros(amount)}`, body }),
    text: `${stay}\n${m.name}\n${m.email}\n${m.phone}\n${m.checkin} – ${m.checkout}, ${m.nights} nits, ${m.guests} persones\n${euros(amount)}${m.notes ? `\n\n${m.notes}` : ''}` };
}

// ---------- Restaurant ----------
// t: { date, time, people, name, email, phone, notes, lang }
const clock = (time, lang) => lang === 'en' ? time : `${+time.slice(0, 2)}${time.slice(3) === '00' ? '' : '.' + time.slice(3)} h`;
const diners = (n, lang) => `${n} ${n === 1 ? tr(lang, 'persona', 'persona', 'person') : tr(lang, 'persones', 'personas', 'people')}`;
const tableRows = (t, lang) => rows([
  [tr(lang, 'Dia', 'Día', 'Day'), day(t.date, lang)],
  [tr(lang, 'Hora', 'Hora', 'Time'), clock(t.time, lang)],
  [tr(lang, 'Persones', 'Personas', 'People'), diners(t.people, lang)],
  t.notes && [tr(lang, 'A tenir en compte', 'A tener en cuenta', 'Notes'), esc(t.notes)],
]);

// To the guest: the table is booked
export function tableConfirmation(env, t) {
  const lang = langOf(t.lang), tt = (...a) => tr(lang, ...a);
  const firstRaw = String(t.name || '').split(/\s+/)[0], first = esc(firstRaw);
  const intro = tt("La taula està reservada. Si no podeu venir o sou més o menys persones, avisa'ns per telèfon o WhatsApp.",
    'La mesa está reservada. Si no podéis venir o sois más o menos personas, avísanos por teléfono o WhatsApp.',
    "Your table is booked. If you can't come or the number of people changes, let us know by phone or WhatsApp.");
  const body = label(tt('Taula reservada', 'Mesa reservada', 'Table booked')) + h1(tt(`Us esperem, ${first}`, `Os esperamos, ${first}`, `See you soon, ${first}`)) +
    script(tt('a la planta baixa', 'en la planta baja', 'on the ground floor')) + p(esc(intro)) + tableRows(t, lang) +
    label(tt('On som', 'Dónde estamos', 'Where we are')) + p(`<a href="${MAPS}" style="color:${C.deep}">${ADDRESS.join('<br>')}</a>`) +
    button(MAPS, tt('Com arribar', 'Cómo llegar', 'Directions')) + `<div style="height:18px"></div>` +
    p(tt(`Truca'ns al <a href="tel:+34667409859" style="color:${C.deep}">${PHONE}</a> o escriu-nos per <a href="${WHATSAPP}" style="color:${C.deep}">WhatsApp</a>.`,
      `Llámanos al <a href="tel:+34667409859" style="color:${C.deep}">${PHONE}</a> o escríbenos por <a href="${WHATSAPP}" style="color:${C.deep}">WhatsApp</a>.`,
      `Call us on <a href="tel:+34667409859" style="color:${C.deep}">${PHONE}</a> or message us on <a href="${WHATSAPP}" style="color:${C.deep}">WhatsApp</a>.`));
  const when = `${day(t.date, lang)}, ${clock(t.time, lang)}`;
  return { to: t.email, subject: tt(`Taula reservada: ${when}`, `Mesa reservada: ${when}`, `Table booked: ${when}`),
    html: layout(env, { preheader: `${when}, ${diners(t.people, lang)}.`, body, image: 'restaurant-barra.jpg', lang }),
    text: `${tt('Hola', 'Hola', 'Hello')} ${firstRaw},\n\n${intro}\n\n${tt('Dia', 'Día', 'Day')}: ${day(t.date, lang)}\n${tt('Hora', 'Hora', 'Time')}: ${clock(t.time, lang)}\n${diners(t.people, lang)}${t.notes ? `\n${t.notes}` : ''}\n\n${tt('On som', 'Dónde estamos', 'Where we are')}: ${ADDRESS.join(', ')}\n${MAPS}${textFooter}` };
}

// To the house: a table booked on the web (it is already in the restaurant's calendar and in Maite)
export function tableNotice(env, t) {
  const body = label('Taula reservada a la web') + h1(esc(t.name)) + script(`per a ${diners(t.people, 'ca')}`) +
    tableRows(t, 'ca') +
    rows([['Telèfon', `<a href="tel:${esc(t.phone.replace(/\s/g, ''))}" style="color:${C.deep}">${esc(t.phone)}</a>`], ['Correu', `<a href="mailto:${esc(t.email)}" style="color:${C.deep}">${esc(t.email)}</a>`]]) +
    langNote(t.lang) + p("Ja és al calendari del restaurant i a Maite. Respon aquest correu per escriure a l'hoste.");
  return { to: env.CONTACT_TO || HOUSE, replyTo: t.email, subject: `Taula: ${t.date} a les ${t.time}, ${t.people} pers. (${t.name})`,
    html: layout(env, { preheader: `${t.name}, ${diners(t.people, 'ca')}, ${clock(t.time, 'ca')}`, body }),
    text: `${t.name}\n${t.phone}\n${t.email}\n${t.date} a les ${t.time}, ${diners(t.people, 'ca')}${t.notes ? `\n\n${t.notes}` : ''}` };
}

// ---------- Event request ----------
// e: { people, message, name, email, phone, lang }. No day yet: the house answers with one.
const quote = (t, color = C.text) => `<div style="border-left:3px solid ${C.sage};padding:4px 0 4px 18px;margin:0 0 24px;font:300 16px/1.7 ${SANS};color:${color};white-space:pre-wrap">${esc(t)}</div>`;

// To the house: what they'd like, with the guest as reply-to
export function eventNotice(env, e) {
  const body = label('Petició d\'esdeveniment') + h1(esc(e.name)) + script(`per a ${diners(e.people, 'ca')}`) + quote(e.message) +
    rows([['Telèfon', `<a href="tel:${esc(e.phone.replace(/\s/g, ''))}" style="color:${C.deep}">${esc(e.phone)}</a>`], ['Correu', `<a href="mailto:${esc(e.email)}" style="color:${C.deep}">${esc(e.email)}</a>`]]) +
    langNote(e.lang) + p("Encara no té dia. Respon aquest correu per proposar-li dia, hora i menú.");
  return { to: env.CONTACT_TO || HOUSE, replyTo: e.email, subject: `Esdeveniment: ${e.people} pers. (${e.name})`,
    html: layout(env, { preheader: e.message.slice(0, 120), body }),
    text: `${e.name}\n${e.phone}\n${e.email}\n${diners(e.people, 'ca')}\n\n${e.message}` };
}

// To the guest: we got it and will write with a day and a menu
export function eventReply(env, e) {
  const lang = langOf(e.lang), tt = (...a) => tr(lang, ...a);
  const firstRaw = e.name.split(/\s+/)[0], first = esc(firstRaw);
  const got = tt('Hem rebut la vostra petició', 'Hemos recibido vuestra petición', "We've received your request");
  const line = tt("Us escriurem aviat amb una proposta de dia, hora i menú. Si és urgent, truca'ns o escriu-nos per WhatsApp.",
    'Os escribiremos pronto con una propuesta de día, hora y menú. Si es urgente, llámanos o escríbenos por WhatsApp.',
    "We'll write soon with a suggested day, time and menu. If it's urgent, call us or message us on WhatsApp.");
  const body = label(got) + h1(tt(`Gràcies, ${first}`, `Gracias, ${first}`, `Thank you, ${first}`)) + script(tt('a la planta baixa', 'en la planta baja', 'on the ground floor')) +
    p(line) + rows([[tt('Persones', 'Personas', 'People'), diners(e.people, lang)]]) +
    label(tt('La vostra petició', 'Vuestra petición', 'Your request')) + quote(e.message, C.muted) +
    button(WHATSAPP, tt('Escriu-nos per WhatsApp', 'Escríbenos por WhatsApp', 'Message us on WhatsApp'));
  return { to: e.email, subject: got,
    html: layout(env, { preheader: tt('Us escriurem aviat.', 'Os escribiremos pronto.', "We'll write soon."), body, image: 'restaurant-barra.jpg', lang }),
    text: `${tt('Hola', 'Hola', 'Hello')} ${firstRaw},\n\n${line.replace(/\.$/, '')} (${PHONE}).\n\n${diners(e.people, lang)}\n${e.message}${textFooter}` };
}

// ---------- Before the stay: the ID documents (lib/guests.js) ----------
// g: { name, email, stay, checkin, checkout, lang, link, again }. again: the reminder, when there are no documents yet
export function docsRequest(env, g) {
  const lang = langOf(g.lang), tt = (...a) => tr(lang, ...a);
  const firstRaw = String(g.name || '').split(/\s+/)[0], first = esc(firstRaw);
  const title = tt("Documents d'identitat", 'Documentos de identidad', 'ID documents');
  const why = tt("Abans que arribeu necessitem el DNI o el passaport de totes les persones que us allotjareu. La llei ens obliga a comunicar qui s'allotja a casa als Mossos d'Esquadra (Reial decret 933/2021).",
    "Antes de que lleguéis necesitamos el DNI o el pasaporte de todas las personas que os alojaréis. La ley nos obliga a comunicar quién se aloja en casa a los Mossos d'Esquadra (Real Decreto 933/2021).",
    "Before you arrive we need the ID card or passport of everyone who will be staying. Spanish law requires us to tell the Catalan police (Mossos d'Esquadra) who is staying (Royal Decree 933/2021).");
  const how = tt("Podeu pujar una foto de cada document amb aquest enllaç. Si us estimeu més no enviar-la, porteu els documents el dia que arribeu i prendrem les dades allà.",
    'Podéis subir una foto de cada documento con este enlace. Si preferís no enviarla, traed los documentos el día que lleguéis y tomaremos los datos allí.',
    "You can upload a photo of each document with this link. If you'd rather not send one, bring the documents on the day you arrive and we'll take the details there.");
  const lead = g.again ? tt('Encara no hem rebut els documents. ', 'Todavía no hemos recibido los documentos. ', "We haven't received the documents yet. ") : '';
  const body = label(title) + h1(tt(`Hola, ${first}`, `Hola, ${first}`, `Hello, ${first}`)) + `<div style="height:14px"></div>` + p(esc(lead + why)) +
    rows([[tt('Allotjament', 'Alojamiento', 'Stay'), esc(stayName(g.stay, lang))], ['Check-in', day(g.checkin, lang)], ['Check-out', day(g.checkout, lang)]]) + p(esc(how)) +
    button(esc(g.link), tt('Puja els documents', 'Sube los documentos', 'Upload the documents'));
  const subject = g.again ? tt("Falten els documents d'identitat", 'Faltan los documentos de identidad', 'ID documents still missing') : tt("Documents d'identitat per a la vostra estada", 'Documentos de identidad para vuestra estancia', 'ID documents for your stay');
  return { to: g.email, subject, html: layout(env, { preheader: tt('Els necessitem abans que arribeu.', 'Los necesitamos antes de que lleguéis.', 'We need them before you arrive.'), body, lang }),
    text: `${tt('Hola', 'Hola', 'Hello')} ${firstRaw},\n\n${lead}${why}\n\n${how}\n\n${g.link}${textFooter}` };
}

// ---------- After the stay ----------
// To every guest with an email, the day after they leave: thanks, and the link to write a Google review.
// Google forbids asking only happy guests or offering anything for a review: everyone gets the same email, and
// whatever they'd rather tell us privately can go in a reply.
export const REVIEW_LINK = 'https://search.google.com/local/writereview?placeid=ChIJK6vlrrVlpBIRBAeTHj5ufvE';
// r: { name, email, stay, lang }
export function reviewRequest(env, r) {
  const lang = langOf(r.lang), tt = (...a) => tr(lang, ...a);
  const firstRaw = String(r.name || '').split(/\s+/)[0], first = esc(firstRaw);
  const where = STAYS[r.stay] ? tt(`a ${STAY_IN[r.stay].ca[0]}`, `en ${STAY_IN[r.stay].es[1].replace(/^del /, 'el ').replace(/^de /, '')}`, `in ${STAY_IN[r.stay].en[1]}`) : tt('a casa', 'en casa', 'with us');
  const thanks = tt(`Gràcies per haver-vos quedat ${where}. Esperem que hàgiu descansat i que el Bedorc us hagi tractat bé.`,
    `Gracias por haberos quedado ${where}. Esperamos que hayáis descansado y que El Bedorc os haya tratado bien.`,
    `Thank you for staying ${where}. We hope you rested and that El Bedorc treated you well.`);
  const ask = tt("Si teniu un moment, ens ajudaria molt que expliquéssiu a Google com ha anat. És el que llegeixen els qui busquen on dormir a la zona, i som una casa petita.",
    'Si tenéis un momento, nos ayudaría mucho que contarais en Google cómo ha ido. Es lo que leen quienes buscan dónde dormir en la zona, y somos una casa pequeña.',
    "If you have a moment, it would help us a lot if you told others on Google how it went. It's what people read when they look for somewhere to stay nearby, and we're a small house.");
  const reply = tt("I si hi ha alguna cosa que hauríem de fer millor, respon aquest correu: el llegim nosaltres.",
    'Y si hay algo que deberíamos hacer mejor, responde a este correo: lo leemos nosotros.',
    "And if there's anything we should do better, just reply to this email: we read it ourselves.");
  const body = label(tt("Després de l'estada", 'Después de la estancia', 'After your stay')) + h1(tt(`Gràcies, ${first}`, `Gracias, ${first}`, `Thank you, ${first}`)) +
    script(tt('fins aviat', 'hasta pronto', 'see you soon')) + p(esc(thanks)) + p(esc(ask)) +
    button(REVIEW_LINK, tt("Escriure l'opinió a Google", 'Escribir la opinión en Google', 'Write a Google review')) + `<div style="height:18px"></div>` + p(esc(reply));
  return { to: r.email, subject: tt('Gràcies per venir a La Casa Vella', 'Gracias por venir a La Casa Vella', 'Thank you for staying at La Casa Vella'),
    html: layout(env, { preheader: tt('Com ha anat?', '¿Qué tal ha ido?', 'How was it?'), body, image: 'hero-vinyes-cel.jpg', lang }),
    text: `${tt('Hola', 'Hola', 'Hello')} ${firstRaw},\n\n${thanks}\n\n${ask}\n${REVIEW_LINK}\n\n${reply}${textFooter}` };
}

// ---------- Instagram plan (lib/plan.js) ----------
// To the house: the plan of next week, or today's stories to post with the link sticker. items: [when, what]
export function planNotice(env, { to, subject, title, intro, items, link }) {
  const body = h1(esc(title)) + p(esc(intro)) + rows(items.map(([k, v]) => [esc(k), esc(v)])) + button(link, 'Obre Maite');
  return { to, subject, html: layout(env, { preheader: intro, body }), text: `${title}\n\n${intro}\n\n${items.map(([k, v]) => `${k}: ${v}`).join('\n')}\n\n${link}` };
}

// ---------- Weekly summary (lib/weekly.js) ----------
// To the house, every Monday, as a short executive report: last week's money with its charts, how this week looks, what is
// still to do (each with its link), this week's Instagram, the web, the ads and SEO. Email-safe: tables and inline styles only,
// charts drawn as table cells. In the text face throughout, which reads better for figures. W: what lib/weekly.js worked out.
const X = { owed: '#b4532a', cava: '#c9a45c', track: '#e4dfd3', ink: C.deep };
const T = (inner, extra = '') => `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;${extra}">${inner}</table>`;
const block = (bg, h) => `<div style="background:${bg};height:${h}px;line-height:${h}px;font-size:0">&nbsp;</div>`;
const sec = t => `<h2 style="font:600 17px/1.3 ${SANS};color:${C.deep};margin:30px 0 12px">${t}</h2>`;
const small = (t, color = C.muted) => `<div style="font:400 13px/1.45 ${SANS};color:${color}">${t}</div>`;
const big = (t, size = 26) => `<div style="font:600 ${size}px/1.1 ${SANS};letter-spacing:-.02em;color:${C.deep}">${t}</div>`;
// A horizontal bar: pct of the track filled
const hbar = (pct, color = C.basil, h = 10) => T(`<tr>${pct > 0 ? `<td width="${Math.max(1, Math.min(100, pct))}%" style="background:${color};height:${h}px;font-size:0;line-height:0">&nbsp;</td>` : ''}${pct < 100 ? `<td style="background:${X.track};height:${h}px;font-size:0;line-height:0">&nbsp;</td>` : ''}</tr>`);
// Tiles two by two (or three in a row)
const tiles = (list, cols = 2) => {
  const rows = [];
  for (let i = 0; i < list.length; i += cols) rows.push(list.slice(i, i + cols));
  const w = Math.floor(100 / cols);
  return T(rows.map(r => `<tr>${r.map((t, j) => `<td width="${w}%" valign="top" style="padding:${j ? '0 0 8px 8px' : '0 0 8px 0'}"><div style="background:${C.ground};padding:14px 14px 13px">${t}</div></td>`).join('')}${r.length < cols ? `<td width="${w}%"></td>`.repeat(cols - r.length) : ''}</tr>`).join(''));
};
// Columns: one per day or week, the value on top and the label under; parts stack from the bottom
const columns = (list, max, height = 110) => T(
  `<tr>${list.map(c => `<td valign="bottom" align="center" style="padding:0 3px;height:${height + 22}px">` +
    `<div style="font:400 11.5px/1.2 ${SANS};color:${C.muted};padding-bottom:4px;white-space:nowrap">${esc(c.text)}</div>` +
    c.parts.filter(([v]) => v > 0).map(([v, color]) => block(color, Math.max(2, Math.round(v / (max || 1) * height)))).join('') + `</td>`).join('')}</tr>` +
  `<tr>${list.map(c => `<td align="center" style="border-top:1px solid ${C.line};padding:6px 0 0;font:400 12px/1.2 ${SANS};color:${C.muted};white-space:nowrap">${esc(c.label)}</td>`).join('')}</tr>`);
const key = (color, t) => `<span style="display:inline-block;width:10px;height:10px;background:${color};vertical-align:-1px;margin-right:6px"></span><span style="font:400 13px/1.4 ${SANS};color:${C.muted};margin-right:18px">${t}</span>`;
const go = (href, t) => href ? `<p style="font:400 14px/1.6 ${SANS};margin:10px 0 0"><a href="${esc(href)}" style="color:${C.basil}">${t}</a></p>` : '';
const DOT = { owed: X.owed, docs: X.cava, ig: C.sage, seo: C.deep };

export function weeklyNotice(env, W) {
  const H = W.hero;
  const head = label('Resum de la setmana') +
    `<h1 style="font:600 26px/1.2 ${SANS};letter-spacing:-.01em;color:${C.deep};margin:0 0 6px">Bon dia Catalunya i benvinguts al Bedorc!</h1>` +
    `<p style="font:400 15px/1.6 ${SANS};color:${C.muted};margin:0 0 22px">Resum de la setmana ${esc(W.range)}.</p>`;
  const hero = small('Ingressos de la setmana') + big(esc(H.total), 44) +
    `<div style="font:400 14px/1.5 ${SANS};color:${H.delta >= 0 ? C.basil : X.owed};margin:6px 0 12px">${esc(H.deltaText)}</div>` +
    hbar(H.staysPct, C.deep, 12).replace(new RegExp(X.track, 'g'), X.cava) +
    `<div style="margin-top:8px">${key(C.deep, `Allotjaments ${esc(H.stays)}`)}${key(X.cava, `Restaurant ${esc(H.restaurant)}`)}</div>` +
    (H.unpaid ? `<p style="font:400 14px/1.5 ${SANS};color:${X.owed};margin:10px 0 0">${esc(H.unpaid.text)} <a href="${esc(H.unpaid.href)}" style="color:${C.basil}">Apunta-ho</a></p>` : '');
  const four = `<div style="margin-top:20px">${tiles(W.tiles.map(t => small(esc(t.label)) + big(esc(t.value)) + small(esc(t.hint))))}</div>`;
  const dayMax = Math.max(...W.days.map(d => d.stays + d.restaurant));
  const daily = sec('Ingressos per dia') + columns(W.days.map(d => ({ label: d.label, text: d.text, parts: [[d.restaurant, X.cava], [d.stays, C.deep]] })), dayMax);
  const weekMax = Math.max(...W.weeks.map(w => w.cents));
  const trend = sec('Les últimes 8 setmanes') + columns(W.weeks.map((w, i) => ({ label: w.label, text: w.text, parts: [[w.cents, i === W.weeks.length - 1 ? C.basil : X.track]] })), weekMax, 80);
  // The P&L: income and expenses as rows, the gross profit last; the month so far under it
  const P = W.pnl, row = (l, v, strong, color = C.text) => `<tr><td style="border-bottom:1px solid ${C.line};padding:8px 10px 8px 0;font:${strong ? 600 : 400} 14px/1.35 ${SANS};color:${color}">${esc(l)}</td>` +
    `<td align="right" style="border-bottom:1px solid ${C.line};padding:8px 0;font:${strong ? 600 : 400} 14px/1.35 ${SANS};color:${color};white-space:nowrap">${esc(v)}</td></tr>`;
  const pnl = !P ? '' : sec('Pèrdues i guanys') + (P.income ? T(
    P.income.map(x => row(x.label, x.text)).join('') + row('Ingressos', P.incomeTotal, true) +
    P.direct.map(x => row(x.label, x.text)).join('') + row('Despeses directes', P.directTotal, true) +
    `<tr><td style="padding:12px 10px 0 0">${small('Benefici brut')}</td><td align="right" style="padding:12px 0 0">${small(P.grossMargin == null ? '' : `${P.grossMargin} % dels ingressos`)}</td></tr>` +
    `<tr><td colspan="2" style="padding:2px 0 14px"><div style="font:600 30px/1.1 ${SANS};letter-spacing:-.02em;color:${P.grossLoss ? X.owed : C.deep}">${esc(P.gross)}</div></td></tr>` +
    P.other.map(x => row(x.label, x.text)).join('') + row('Altres despeses', P.otherTotal, true) +
    row('Resultat', P.result, true, P.loss ? X.owed : C.deep), `border-top:1px solid ${C.line}`) : '') +
    (P.month ? `<p style="font:400 14px/1.6 ${SANS};color:${C.text};margin:12px 0 0">${esc(P.month.label)}: ${esc(P.month.income)} d'ingressos, ${esc(P.month.gross)} de benefici brut, ${esc(P.month.result)} de resultat.</p>` : '') +
    (P.missing ? `<p style="font:400 14px/1.5 ${SANS};color:${X.owed};margin:10px 0 0">${esc(P.missing)}</p>` : '') + go(P.href, 'Obre Analítica');
  const perStay = sec('Nits ocupades per allotjament') + T(W.perStay.map(s =>
    `<tr><td width="110" style="padding:5px 10px 5px 0;font:400 13.5px/1.3 ${SANS};color:${C.text};white-space:nowrap">${esc(s.name)}</td><td style="padding:5px 0">${hbar(Math.round(s.nights / 7 * 100))}</td>` +
    `<td width="54" align="right" style="padding:5px 0 5px 10px;font:400 13px/1.3 ${SANS};color:${C.muted};white-space:nowrap">${s.nights} de 7</td></tr>`).join(''));
  const outlook = sec('Com es presenta aquesta setmana') + tiles(W.outlook.map(o => big(esc(o.value), 22) + `<div style="margin:8px 0 6px">${hbar(o.pct, C.basil, 6)}</div>` + small(esc(o.label))), 3);
  const todo = sec('Per fer') + (W.todo.length ? T(W.todo.map(i =>
    `<tr><td width="22" valign="middle" style="border-bottom:1px solid ${C.line};padding:12px 0"><span style="display:inline-block;width:10px;height:10px;border-radius:5px;background:${DOT[i.kind] || C.deep}"></span></td>` +
    `<td style="border-bottom:1px solid ${C.line};padding:12px 8px 12px 0"><a href="${esc(i.href)}" style="font:500 15px/1.4 ${SANS};color:${C.text};text-decoration:none">${esc(i.text)}</a>${small(esc(i.sub))}</td>` +
    `<td align="right" style="border-bottom:1px solid ${C.line};padding:12px 0;white-space:nowrap"><a href="${esc(i.href)}" style="font:400 13px/1.4 ${SANS};color:${C.basil}">${esc(i.action)}</a></td></tr>`).join(''), `border-top:1px solid ${C.line}`)
    : `<p style="font:400 15px/1.6 ${SANS};color:${C.text};margin:0">No queda res per fer.</p>`) + go(W.links.bookings, 'Totes les reserves amb coses pendents');
  const parts = [W.counts.posts && `<b style="color:${C.deep}">${W.counts.posts === 1 ? '1 post' : `${W.counts.posts} posts`}</b>`, W.counts.stories && `<b style="color:${C.deep}">${W.counts.stories === 1 ? '1 story' : `${W.counts.stories} stories`}</b>`].filter(Boolean);
  const ig = sec('Instagram aquesta setmana') +
    `<p style="font:400 16px/1.5 ${SANS};color:${C.text};margin:0 0 10px">${parts.length ? `Surten ${parts.join(' i ')}.` : 'Aquesta setmana no hi ha res programat.'}</p>` +
    (W.social.length ? T(W.social.map(x =>
      `<tr><td width="56" valign="middle" style="border-bottom:1px solid ${C.line};padding:11px 12px 11px 0"><div style="background:${x.story ? C.sage : C.deep};color:${x.story ? C.deep : C.onDeep};font:600 12px/1 ${SANS};text-align:center;padding:6px 0">${x.story ? 'Story' : 'Post'}</div></td>` +
      `<td style="border-bottom:1px solid ${C.line};padding:11px 0"><a href="${esc(x.href)}" style="font:500 15px/1.4 ${SANS};color:${C.text};text-decoration:none">${esc(x.title)}</a>${small(esc(x.when))}</td></tr>`).join(''), `border-top:1px solid ${C.line}`) : '') +
    `<p style="font:400 14px/1.6 ${SANS};color:${C.text};margin:10px 0 0">La setmana passada ${W.published === 1 ? "se'n va publicar 1" : `se'n van publicar ${W.published}`}. <a href="${esc(W.links.social)}" style="color:${C.basil}">Obre el pla</a></p>`;
  let web = '';
  if (W.web) {
    const v = W.web, top = Math.max(1, ...v.sources.map(x => x[1]));
    const funnel = [['Visites', v.visits, C.deep, C.onDeep, 100], ['Miren el preu d\'una estada', v.checkouts, C.basil, C.onDeep, 80], ['Arriben al pagament', v.payments || 0, C.basil, C.onDeep, 62], ['Paguen', v.purchases, C.sage, C.deep, 46]].map(([t, k, bg, fg, w]) =>
      T(`<tr><td width="${w}%" style="background:${bg};padding:8px 12px;font:400 13.5px/1.3 ${SANS};color:${fg}">${t}<span style="float:right">${k}</span></td>${w < 100 ? '<td></td>' : ''}</tr>`, 'margin-bottom:6px')).join('');
    const sources = T(v.sources.map(([sname, k]) => `<tr><td width="130" style="padding:5px 10px 5px 0;font:400 13.5px/1.3 ${SANS};color:${C.text}">${esc(sname)}</td><td style="padding:5px 0">${hbar(Math.round(k / top * 100))}</td><td width="40" align="right" style="padding:5px 0 5px 10px;font:400 13px/1.3 ${SANS};color:${C.muted}">${k}</td></tr>`).join(''));
    web = sec('La web') + funnel + `<div style="font:600 14px/1.3 ${SANS};color:${C.deep};margin:18px 0 8px">D'on vénen</div>` + sources + go(W.links.web, 'Obre PostHog');
  }
  const adTiles = [
    W.ads && small('Meta: inversió') + big(esc(W.ads.spend)) + small(esc(W.ads.clicks ? `${W.ads.clicks} clics, ${W.ads.perClick} cada un` : 'Cap clic a la web')),
    W.reviews && small('Ressenyes a Google') + big(esc(W.reviews.rating)) + small(esc(`${W.reviews.count} opinions${W.reviews.more ? `, ${W.reviews.more} més` : ''}`)),
  ].filter(Boolean);
  const found = W.search && `A la cerca de Google, ${W.search.range}: ${W.search.clicks === 1 ? '1 clic' : `${W.search.clicks} clics`} i ${W.search.impressions} impressions, posició mitjana ${W.search.position}.${W.search.queries.length ? ` El que més es busca: ${W.search.queries.map(q => `«${q}»`).join(', ')}.` : ''}`;
  const adsSeo = adTiles.length || W.seo || found ? sec(W.ads ? 'Anuncis i SEO' : 'SEO') + (adTiles.length ? tiles(adTiles) : '') +
    (W.seo && W.seo.what.length ? `<p style="font:400 14px/1.6 ${SANS};color:${C.text};margin:6px 0 0">Aquesta setmana: ${esc(W.seo.what.join(', '))}. <a href="${esc(W.seo.href)}" style="color:${C.basil}">Llegeix l'informe</a></p>` : '') +
    (found ? `<p style="font:400 14px/1.6 ${SANS};color:${C.text};margin:6px 0 0">${esc(found)}</p>` : '') +
    (W.ads ? go(W.links.ads, 'Obre els anuncis de Meta') : '') : '';
  const body = head + hero + four + pnl + daily + trend + perStay + outlook + todo + ig + web + adsSeo + `<div style="margin-top:30px">${button(W.links.maite, 'Obre Maite')}</div>`;

  const list = (t, l) => l.length ? `\n\n${t}\n` + l.join('\n') : '';
  const text = `Bon dia Catalunya i benvinguts al Bedorc!\nResum de la setmana ${W.range}.\n\nIngressos: ${H.total} (allotjaments ${H.stays}, restaurant ${H.restaurant}). ${H.deltaText}.${H.unpaid ? ` ${H.unpaid.text}` : ''}` +
    list('Xifres', W.tiles.map(t => `${t.label}: ${t.value} (${t.hint})`)) +
    (P?.income ? list('Pèrdues i guanys', [...P.income.map(x => `${x.label}: ${x.text}`), `Ingressos: ${P.incomeTotal}`, ...P.direct.map(x => `${x.label}: ${x.text}`), `Despeses directes: ${P.directTotal}`,
      `Benefici brut: ${P.gross}${P.grossMargin == null ? '' : ` (${P.grossMargin} %)`}`, ...P.other.map(x => `${x.label}: ${x.text}`), `Altres despeses: ${P.otherTotal}`, `Resultat: ${P.result}`,
      ...(P.month ? [`${P.month.label}: ${P.month.gross} de benefici brut, ${P.month.result} de resultat`] : [])]) : '') +
    (P?.missing ? `\n\n${P.missing} ${P.href}` : '') +
    list('Aquesta setmana', W.outlook.map(o => `${o.label}: ${o.value}`)) +
    list('Per fer', W.todo.map(i => `- ${i.text} (${i.sub}): ${i.href}`)) +
    list('Instagram aquesta setmana', W.social.map(x => `- ${x.story ? 'Story' : 'Post'}: ${x.title}, ${x.when}`)) +
    (W.web ? list('La web', [`Visites: ${W.web.visits}`, `Miren el preu d'una estada: ${W.web.checkouts}`, `Arriben al pagament: ${W.web.payments || 0}`, `Paguen: ${W.web.purchases}`, ...W.web.sources.map(([a, b]) => `${a}: ${b}`)]) : '') +
    (W.ads ? list('Anuncis de Meta', [`Inversió: ${W.ads.spend}`, `Clics: ${W.ads.clicks}`]) : '') +
    (W.seo ? list('SEO', [W.seo.what.join(', '), W.seo.href]) : '') + (W.search ? list('Cerca de Google', [found]) : '') + `\n\n${W.links.maite}`;
  return { to: W.to, subject: W.subject, html: layout(env, { preheader: `${H.total}. ${H.deltaText}.`, body }), text };
}
