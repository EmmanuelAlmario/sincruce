import { API_URL } from './api.ts';

// Cuenta el uso sin cookies y sin enviar nada que identifique a la persona (la API ni guarda la IP). Respeta «No rastrear».
type Tipo = 'visita' | 'horarios' | 'recorrido_fin' | 'recorrido_salto' | 'copiar';
const noRastrear = () => navigator.doNotTrack === '1' || (navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl === true;

// Latido: «sigo en la página», cada minuto y solo con la pestaña a la vista. No se guarda en la base: alimenta el contador en vivo del panel.
export function latir(que: () => { programa: string; semestre: string }) {
  if (!API_URL || noRastrear()) return () => {};
  const uno = () => { if (document.visibilityState === 'visible') fetch(`${API_URL}/api/latido`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(que()), keepalive: true }).catch(() => {}); };
  uno();
  const t = setInterval(uno, 60_000);
  document.addEventListener('visibilitychange', uno);
  return () => { clearInterval(t); document.removeEventListener('visibilitychange', uno); };
}

export function track(tipo: Tipo, extra: { programa?: string; semestre?: string; combinaciones?: number } = {}) {
  if (!API_URL || noRastrear()) return;
  fetch(`${API_URL}/api/eventos`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ tipo, ...extra }), keepalive: true }).catch(() => {});
}
