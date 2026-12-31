// Google Drive for the guests' ID documents: one folder per booking inside DOCS_FOLDER ("05.01 Documentació checkin").
// A service account has no storage of its own, so DOCS_FOLDER must be on a shared drive the account can edit,
// or GOOGLE_DRIVE_AS names the Workspace user it acts for (domain-wide delegation, scope drive).
import { googleToken } from './booking.js';

export const DOC_TYPES = ['image/jpeg', 'image/png', 'image/heic', 'image/heif', 'image/webp', 'application/pdf'];
export const DOC_MAX = 15 * 1024 * 1024;
const dmy = d => d.split('-').reverse().join('/');

// Saves one ID document of a booking, from Maite (functions/api/maite/docs.js) or from the guest (functions/api/guests.js).
// The first one makes the booking's folder in DOCS_FOLDER, numbered after the folders already there
// ("05.01.07 - Marta Vila (20/10/2026 - 23/10/2026)"); that number is the booking's reference from then on.
// The folder is kept on the calendar event, and the documents item of the checklist is ticked.
// b: the event as a booking; more: other private properties to save with it. Returns the event as it is now
export async function saveDoc(env, cal, ev, b, { name, type, bytes }, more = {}) {
  const d = await drive(env), p = { ...ev.extendedProperties?.private };
  if (!p.docsFolder) {
    // "05.01 Documentació checkin" → bookings are 05.01.01, 05.01.02…
    const prefix = ((await d.get(env.DOCS_FOLDER)).name.match(/^[\d.]*\d/) || ['05.01'])[0];
    const taken = (await d.folders(env.DOCS_FOLDER)).map(f => f.name.startsWith(prefix + '.') ? parseInt(f.name.slice(prefix.length + 1), 10) : 0).filter(n => n > 0);
    const ref = String(Math.max(0, ...taken) + 1).padStart(2, '0');
    const folder = await d.folder(`${prefix}.${ref} - ${b.name || b.title} (${dmy(b.first)} - ${dmy(b.until)})`, env.DOCS_FOLDER);
    p.docsFolder = folder.id; p.ref = ref;
    // Saved straight away, so a second file goes to the same folder even if this upload fails
    await cal.patch(b.id, { extendedProperties: { private: p } });
  }
  await d.upload(p.docsFolder, name, type, bytes);
  return cal.patch(b.id, { extendedProperties: { private: { ...p, docs: 'yes', ...more } } });
}

const API = 'https://www.googleapis.com/drive/v3/files', UPLOAD = 'https://www.googleapis.com/upload/drive/v3/files';
const FOLDER = 'application/vnd.google-apps.folder';

export const driveConfigured = env => !!(env.DOCS_FOLDER && env.GOOGLE_SA_EMAIL && env.GOOGLE_SA_KEY);

export async function drive(env) {
  const token = await googleToken(env, 'https://www.googleapis.com/auth/drive', env.GOOGLE_DRIVE_AS || '');
  const auth = { authorization: 'Bearer ' + token };
  const call = async (url, opt = {}) => {
    const r = await fetch(url, { ...opt, headers: { ...auth, ...opt.headers } });
    if (!r.ok) throw new Error(`drive ${opt.method || 'GET'} ${r.status}`);
    return r.json();
  };
  const all = 'supportsAllDrives=true&includeItemsFromAllDrives=true';
  return {
    get: id => call(`${API}/${encodeURIComponent(id)}?fields=id,name&supportsAllDrives=true`),
    folders: async parent => (await call(`${API}?${all}&pageSize=1000&fields=files(id,name)&q=${encodeURIComponent(`'${parent}' in parents and mimeType='${FOLDER}' and trashed=false`)}`)).files || [],
    folder: (name, parent) => call(`${API}?supportsAllDrives=true&fields=id,name`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name, mimeType: FOLDER, parents: [parent] }) }),
    // One multipart request: the file's name and folder, then its bytes
    async upload(parent, name, type, bytes) {
      const cut = 'maite' + crypto.randomUUID();
      const head = `--${cut}\r\ncontent-type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify({ name, parents: [parent] })}\r\n--${cut}\r\ncontent-type: ${type}\r\n\r\n`;
      const body = new Blob([head, bytes, `\r\n--${cut}--`]);
      return call(`${UPLOAD}?uploadType=multipart&supportsAllDrives=true&fields=id,name`, { method: 'POST', headers: { 'content-type': `multipart/related; boundary=${cut}` }, body });
    },
  };
}
