// Kontaktbogen: Fotos + Bearbeitung lokal im Browser (IndexedDB). Nichts wird hochgeladen.
let dbp;
function db() {
  return dbp ||= new Promise((res, rej) => {
    const r = indexedDB.open('rahmen', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('photos', { keyPath: 'id' });
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  });
}
const tx = async (mode, fn) => { const d = await db(); return new Promise((res, rej) => { const t = d.transaction('photos', mode); const s = t.objectStore('photos'); const out = fn(s); t.oncomplete = () => res(out.result ?? out); t.onerror = () => rej(t.error); }); };

export const savePhoto = rec => tx('readwrite', s => s.put(rec));
export const getPhoto = id => tx('readonly', s => s.get(id));
export const delPhoto = id => tx('readwrite', s => s.delete(id));
export async function listPhotos() {
  const all = await tx('readonly', s => s.getAll());
  return all.sort((a, b) => b.created - a.created);
}
