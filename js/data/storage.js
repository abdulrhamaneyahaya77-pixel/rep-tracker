// Seul fichier qui touche au stockage. Les écrans passent toujours par lui.
//  - IndexedDB : l'historique, qui grandit.
//  - localStorage : la séance en cours et les réglages, petits et lus immédiatement.

const STORE = 'sessions';

function openDb() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('rep-tracker', 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE, { keyPath: 'id' });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function run(mode, action) {
  const db = await openDb();
  try {
    return await new Promise((resolve, reject) => {
      const transaction = db.transaction(STORE, mode);
      const request = action(transaction.objectStore(STORE));
      transaction.oncomplete = () => resolve(request.result);
      transaction.onerror = transaction.onabort = () => reject(transaction.error);
    });
  } finally {
    db.close();
  }
}

// put() remplace la séance qui a le même id : enregistrer deux fois ne crée pas de doublon.
export const saveSession = (session) => run('readwrite', (store) => store.put(session));
export const loadSessions = () => run('readonly', (store) => store.getAll());

function read(key) {
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch {
    return null; // stockage bloqué ou contenu abîmé : on repart de zéro
  }
}

function write(key, value) {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    console.error('Enregistrement impossible', error);
  }
}

export const loadDraft = () => read('draft');
export const saveDraft = (workout) => write('draft', workout);
export const loadSettings = () => read('settings') ?? {};
export const saveSettings = (changes) => write('settings', { ...loadSettings(), ...changes });
