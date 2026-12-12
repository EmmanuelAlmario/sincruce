import { API_URL } from './api.ts';

// Cuenta el uso sin cookies y sin enviar nada que identifique a la persona (la API ni guarda la IP). Respeta «No rastrear».
type Tipo = 'visita' | 'horarios' | 'recorrido_fin' | 'recorrido_salto' | 'copiar';
const noRastrear = () => navigator.doNotTrack === '1' || (navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl === true;

export function track(tipo: Tipo, extra: { programa?: string; semestre?: string; combinaciones?: number } = {}) {
  if (!API_URL || noRastrear()) return;
  fetch(`${API_URL}/api/eventos`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ tipo, ...extra }), keepalive: true }).catch(() => {});
}
