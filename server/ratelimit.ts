/// <reference types="@cloudflare/workers-types" />
// Limiti di frequenza su D1: un contatore per chiave e finestra fissa. Un solo UPDATE ... RETURNING,
// quindi due richieste insieme non superano il tetto. Le finestre vecchie si cancellano strada facendo.
export const RATE = {
  login: { max: 60, seconds: 600 }, // per IP: accessi con Google e nuovi ospiti (alto per chi è dietro il CGNAT dell'operatore)
  pushTest: { max: 5, seconds: 3600 }, // per utente: notifiche di prova
  upload: { max: 120, seconds: 3600 }, // per utente: file caricati
  sync: { max: 120, seconds: 3600 }, // per utente: lotti di sincronizzazione (il telefono ne manda pochi all'ora)
  pull: { max: 300, seconds: 3600 }, // per utente: letture con dati (una sincronizzazione completa da 20 000 record ne usa 40)
  bikeDelete: { max: 30, seconds: 3600 }, // per utente: ogni cancellazione di moto rilegge tutti i record
  syncDay: { max: 500, seconds: 86_400 }, // per utente: fino a 25 000 righe scritte al giorno (D1 gratuito: 100 000 in tutto)
  guestDay: { max: 300, seconds: 86_400 }, // per tutti: nuovi ospiti al giorno, poi solo accesso con Google fino a domani
  export: { max: 5, seconds: 3600 }, // per utente: ogni export rilegge tutti i file da R2
} as const
export type RateName = keyof typeof RATE

// Finestra corrente: chiave del contatore, inizio e secondi che mancano alla prossima
const slot = (name: RateName, who: string, nowMs: number) => {
  const { max, seconds } = RATE[name]
  const window = Math.floor(nowMs / 1000 / seconds) * seconds
  return { max, key: `${name}:${who}`, window, retryAfter: window + seconds - Math.floor(nowMs / 1000) }
}

export const hit = async (db: D1Database, name: RateName, who: string, nowMs = Date.now()) => {
  const { max, key, window, retryAfter } = slot(name, who, nowMs)
  const row = await db
    .prepare('INSERT INTO rate_limits(key, window, count) VALUES (?1, ?2, 1) ON CONFLICT(key, window) DO UPDATE SET count = count + 1 RETURNING count')
    .bind(key, window)
    .first<{ count: number }>()
  if ((row?.count ?? 1) === 1) await db.prepare('DELETE FROM rate_limits WHERE window < ?').bind(window - 86_400).run()
  const ok = (row?.count ?? 1) <= max
  return { ok, retryAfter: ok ? 0 : retryAfter }
}

// Solo lettura: secondi di attesa se la finestra corrente è già piena, altrimenti 0
export const full = async (db: D1Database, name: RateName, who: string, nowMs = Date.now()) => {
  const { max, key, window, retryAfter } = slot(name, who, nowMs)
  const row = await db.prepare('SELECT count FROM rate_limits WHERE key = ?1 AND window = ?2').bind(key, window).first<{ count: number }>()
  return (row?.count ?? 0) >= max ? retryAfter : 0
}

// IPv6: chi ha un /64 può cambiare indirizzo a piacere, quindi conta il prefisso; IPv4 resta intero
export const ipKey = (ip: string) => {
  if (!ip.includes(':')) return ip
  const [head = '', tail = ''] = ip.toLowerCase().split('::')
  const h = head ? head.split(':') : []
  const t = tail ? tail.split(':') : []
  const full = ip.includes('::') ? [...h, ...Array(Math.max(0, 8 - h.length - t.length)).fill('0'), ...t] : h
  return `${full.slice(0, 4).map((x) => x.replace(/^0+(?=.)/, '')).join(':')}::/64`
}
