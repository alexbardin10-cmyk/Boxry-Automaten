// Supabase-Verbindung (nur aktiv, wenn URL und Key in config.js stehen)
const c = window.BOXRY_CONFIG?.SUPABASE || {};
export const useSupabase = Boolean(c.URL && c.ANON_KEY);

let client = null;
export async function supa() {
  if (!useSupabase) return null;
  if (client) return client;
  if (!window.supabase) {
    await new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = "js/vendor/supabase.js";
      s.onload = resolve; s.onerror = reject;
      document.head.appendChild(s);
    });
  }
  client = window.supabase.createClient(c.URL, c.ANON_KEY, { auth: { persistSession: true, storageKey: "boxry.auth" } });
  return client;
}

// Geheime, zufällige Geräte-ID (128 Bit) für Bewertungen und Stimmen ohne Konto
export function deviceId() {
  const KEY = "boxry.device.v2";
  try {
    let id = localStorage.getItem(KEY);
    if (!id) {
      id = [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, "0")).join("");
      localStorage.setItem(KEY, id);
    }
    return id;
  } catch (e) {
    return (window.__boxryDevice ||= [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, "0")).join(""));
  }
}
