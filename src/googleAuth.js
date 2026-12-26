import { supabase, supabaseUrl, supabaseKey } from "./supabase.js";

// Google, giriş ekranını iframe içinde açmaz; portalda giriş ayrı pencerede yapılır.
const FLAG = "yazili-google-giris";
const START = "google-giris";
const SESSION = "yazili-oturum";
const ACK = "yazili-oturum-alindi";

export async function isGoogleEnabled() {
  try {
    const response = await fetch(`${supabaseUrl}/auth/v1/settings`, { headers: { apikey: supabaseKey } });
    return response.ok && (await response.json()).external?.google === true;
  } catch {
    return false;
  }
}

const oauth = () => supabase.auth.signInWithOAuth({ provider: "google", options: { redirectTo: window.location.origin } });

export async function signInWithGoogle() {
  if (window.self === window.top) {
    const { error } = await oauth();
    if (error) throw error;
    return;
  }
  const popup = window.open(`${window.location.origin}/?${START}=1`, "_blank", "width=480,height=680");
  if (!popup) throw new Error("Giriş penceresi açılamadı. Açılır pencerelere izin verin.");
  const receive = async (event) => {
    if (event.origin !== window.location.origin || event.source !== popup || event.data?.type !== SESSION) return;
    window.removeEventListener("message", receive);
    const { error } = await supabase.auth.setSession(event.data.tokens);
    if (!error) popup.postMessage({ type: ACK }, window.location.origin);
  };
  window.addEventListener("message", receive);
}

// Açılan giriş penceresinde çalışır: Google'a gider, dönünce oturumu portaldaki çerçeveye aktarır.
export function runSignInPopup() {
  const starting = new URLSearchParams(window.location.search).has(START);
  if (starting) {
    sessionStorage.setItem(FLAG, "1");
    oauth();
    return;
  }
  if (!sessionStorage.getItem(FLAG) || !window.opener) return;
  window.addEventListener("message", (event) => {
    if (event.origin !== window.location.origin || event.data?.type !== ACK) return;
    // Aynı yenileme anahtarını iki yerde kullanmamak için pencerenin kopyasını sil.
    Object.keys(localStorage).filter((k) => /^sb-.*-auth-token$/.test(k)).forEach((k) => localStorage.removeItem(k));
    sessionStorage.removeItem(FLAG);
    window.close();
  });
  supabase.auth.getSession().then(({ data }) => {
    if (!data.session) return;
    const { access_token, refresh_token } = data.session;
    window.opener.postMessage({ type: SESSION, tokens: { access_token, refresh_token } }, window.location.origin);
  });
}
