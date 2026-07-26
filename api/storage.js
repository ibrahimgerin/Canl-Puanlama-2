// Vercel Serverless Function — canlı puanlama uygulamasının tüm veri
// okuma/yazma isteklerini karşılar. Veri, Upstash Redis'te (Vercel
// Marketplace üzerinden bağlanan, eski adıyla "Vercel KV") tutulur.
//
// ÖNEMLİ: Bu dosyanın çalışması için Vercel dashboard'unda projene
// Marketplace'ten bir Upstash Redis veritabanı bağlaman gerekiyor —
// bkz. README.md.
//
// Uç noktalar:
//   GET    /api/storage?key=xxx        -> { value }
//   GET    /api/storage?list=prefix    -> { keys: [...] }
//   POST   /api/storage  { key, value } -> { ok: true }
//   DELETE /api/storage?key=xxx         -> { ok: true }

import { Redis } from "@upstash/redis";

// Vercel'in Upstash entegrasyonu, projeye göre farklı isimlerde ortam
// değişkenleri ekleyebiliyor (KV_REST_API_* ya da UPSTASH_REDIS_REST_*).
// İkisini de deniyoruz ki hangi isimle geldiyse çalışsın.
const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;

const redis = url && token ? new Redis({ url, token }) : null;

// Değeri her zaman { raw: <string> } sarmalıyla saklıyoruz — bazı Redis
// istemcileri JSON içeriğini otomatik parse edip döndürebiliyor; bu sarmal
// sayesinde ne olursa olsun geriye hep aynı ham string döner.
async function readRaw(key) {
  const stored = await redis.get(key);
  if (stored === null || stored === undefined) return null;
  const parsed = typeof stored === "string" ? JSON.parse(stored) : stored;
  return parsed && typeof parsed === "object" && "raw" in parsed ? parsed.raw : null;
}

export default async function handler(req, res) {
  if (!redis) {
    return res.status(500).json({
      error:
        "Veritabanı bağlı değil. Vercel dashboard → Storage → Marketplace'ten bir Upstash Redis veritabanı oluşturup projeye bağla, sonra yeniden deploy et.",
    });
  }

  try {
    if (req.method === "GET") {
      if (req.query.list !== undefined) {
        const prefix = (req.query.list || "").toString();
        const keys = await redis.keys(`${prefix}*`);
        return res.status(200).json({ keys });
      }

      const key = (req.query.key || "").toString();
      if (!key) return res.status(400).json({ error: "key gerekli" });
      const value = await readRaw(key);
      return res.status(200).json({ value });
    }

    if (req.method === "POST") {
      const body = req.body || {};
      const { key, value } = body;
      if (!key) return res.status(400).json({ error: "key gerekli" });
      await redis.set(key, JSON.stringify({ raw: value }));
      return res.status(200).json({ ok: true });
    }

    if (req.method === "DELETE") {
      const key = (req.query.key || "").toString();
      if (!key) return res.status(400).json({ error: "key gerekli" });
      await redis.del(key);
      return res.status(200).json({ ok: true });
    }

    return res.status(405).json({ error: "Desteklenmeyen metod" });
  } catch (err) {
    return res.status(500).json({ error: String(err && err.message ? err.message : err) });
  }
}
