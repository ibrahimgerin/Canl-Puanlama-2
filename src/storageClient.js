// Bu modül, Claude artifact ortamındaki window.storage API'siyle AYNI imzayı
// (get/set/list/delete, ikinci parametre "shared" - burada yok sayılıyor çünkü
// bu uygulamada zaten her şey paylaşımlı/ortak veri) taklit eder. Böylece
// App.jsx dosyasında neredeyse hiçbir satır değişmeden çalışmaya devam eder.
//
// Gerçek veri, Vercel Serverless Function üzerinden Vercel KV'ye yazılıp
// okunuyor. Bkz: api/storage.js

const BASE = "/api/storage";

async function get(key) {
  const res = await fetch(`${BASE}?key=${encodeURIComponent(key)}`);
  if (!res.ok) throw new Error("storage get failed: " + res.status);
  const data = await res.json();
  if (data.value === null || data.value === undefined) {
    // Orijinal API, olmayan bir anahtar için hata fırlatıyordu (try/catch ile
    // yakalanacak şekilde tasarlanmıştı) — aynı davranışı koruyoruz.
    throw new Error("not found");
  }
  return { key, value: data.value, shared: true };
}

async function set(key, value) {
  const res = await fetch(BASE, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ key, value }),
  });
  if (!res.ok) return null;
  return { key, value, shared: true };
}

async function list(prefix) {
  const res = await fetch(`${BASE}?list=${encodeURIComponent(prefix || "")}`);
  if (!res.ok) throw new Error("storage list failed: " + res.status);
  const data = await res.json();
  return { keys: data.keys || [], prefix, shared: true };
}

async function del(key) {
  const res = await fetch(`${BASE}?key=${encodeURIComponent(key)}`, { method: "DELETE" });
  if (!res.ok) throw new Error("storage delete failed: " + res.status);
  return { key, deleted: true, shared: true };
}

const storage = { get, set, list, delete: del };
export default storage;
