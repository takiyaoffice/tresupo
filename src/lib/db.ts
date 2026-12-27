/** IndexedDB の薄いラッパー。kv = アプリの状態、photos = 廃止した記録写真の旧データ（全消去・復元時に空にするためだけに残す） */
let dbp: Promise<IDBDatabase> | null = null;

function open(): Promise<IDBDatabase> {
  dbp ??= new Promise<IDBDatabase>((resolve, reject) => {
    const req = indexedDB.open('tresupo', 1);
    req.onupgradeneeded = () => {
      req.result.createObjectStore('kv');
      req.result.createObjectStore('photos');
    };
    req.onsuccess = () => {
      // iOS ではバックグラウンド中に接続が切られることがあるため、次回アクセスで開き直す
      req.result.onclose = () => (dbp = null);
      req.result.onversionchange = () => {
        req.result.close();
        dbp = null;
      };
      resolve(req.result);
    };
    req.onerror = () => reject(req.error);
  }).catch((e) => {
    dbp = null;
    throw e;
  });
  return dbp;
}

type StoreName = 'kv' | 'photos';

async function run<T>(stores: StoreName[], mode: IDBTransactionMode, fn: (tx: IDBTransaction) => IDBRequest<T> | void): Promise<T> {
  const attempt = async () => {
    const db = await open();
    return new Promise<T>((resolve, reject) => {
      const tx = db.transaction(stores, mode);
      const req = fn(tx);
      tx.oncomplete = () => resolve(req ? req.result : (undefined as T));
      tx.onerror = tx.onabort = () => reject(tx.error);
    });
  };
  try {
    return await attempt();
  } catch (e) {
    if (!(e instanceof DOMException) || e.name !== 'InvalidStateError') throw e;
    dbp = null;
    return attempt();
  }
}

export async function loadAll(): Promise<Record<string, unknown>> {
  const out: Record<string, unknown> = {};
  await run(['kv'], 'readonly', (tx) => {
    const req = tx.objectStore('kv').openCursor();
    req.onsuccess = () => {
      const c = req.result;
      if (!c) return;
      out[String(c.key)] = c.value;
      c.continue();
    };
  });
  return out;
}

export const saveKeys = (values: Record<string, unknown>) =>
  run<void>(['kv'], 'readwrite', (tx) => {
    for (const [k, v] of Object.entries(values)) tx.objectStore('kv').put(v, k);
  });

/** 状態全体を 1 トランザクションで置き換える（途中で失敗したら元のまま） */
export const replaceAll = (values: Record<string, unknown>) =>
  run<void>(['kv', 'photos'], 'readwrite', (tx) => {
    const kv = tx.objectStore('kv');
    kv.clear();
    tx.objectStore('photos').clear();
    for (const [k, v] of Object.entries(values)) kv.put(v, k);
  });
