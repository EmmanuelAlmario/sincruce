import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Download, LogOut, RefreshCw, Trash2, BarChart3 } from 'lucide-react';
import { API_URL } from '../api.ts';
import { Logo } from '../Marca.tsx';
import './admin.css';

// Panel privado: leer, exportar y borrar opiniones. Las visitas y métricas se ven en Grafana (VITE_GRAFANA_URL).
// El token vive en sessionStorage (se borra al cerrar la pestaña) y vence a los 60 minutos; no hay cookies.
const GRAFANA_URL: string = import.meta.env.VITE_GRAFANA_URL ?? '';
const CLAVE = 'sincruce-admin';
const PREGUNTAS: [string, string][] = [['logro', 'Qué quería lograr'], ['confuso', 'Qué no entendió'], ['falto', 'Qué le faltó'], ['usarias', 'Lo usaría'], ['coincide', 'Coincide con un horario real']];
type Sesion = { token: string; expira: number };
type Op = { id: number; creado: string; programa: string | null; semestre: string | null; opcion: number | null; combinaciones: number | null; contacto: string | null } & Record<string, string | number | null>;
type Pagina = { content: Op[]; page: { number: number; totalPages: number; totalElements: number } };

const leer = (): Sesion | null => { try { const s = JSON.parse(sessionStorage.getItem(CLAVE) ?? 'null') as Sesion | null; return s && s.expira > Date.now() ? s : null; } catch { return null; } };
const fecha = (iso: string) => new Date(iso).toLocaleString('es-CO', { timeZone: 'America/Bogota', dateStyle: 'medium', timeStyle: 'short' });

class SesionVencida extends Error {}
async function pedir(s: Sesion, ruta: string, init: RequestInit = {}) {
  const r = await fetch(`${API_URL}/api/admin${ruta}`, { ...init, headers: { ...init.headers, Authorization: `Bearer ${s.token}` } });
  if (r.status === 401) throw new SesionVencida();
  if (!r.ok) throw new Error(String(r.status));
  return r;
}

function Login({ onEntrar }: { onEntrar: (s: Sesion) => void }) {
  const [clave, setClave] = useState(''), [codigo, setCodigo] = useState(''), [msg, setMsg] = useState(''), [ocupado, setOcupado] = useState(false);
  async function enviar(e: FormEvent) {
    e.preventDefault(); setOcupado(true); setMsg('');
    try {
      const r = await fetch(`${API_URL}/api/admin/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ clave, codigo: codigo.trim() }) });
      if (r.status === 429) return setMsg('Demasiados intentos. Espera unos 15 minutos.');
      if (r.status === 503) return setMsg('El panel está apagado en el servidor.');
      if (!r.ok) return setMsg('Clave o código incorrectos.');
      const j = (await r.json()) as { token: string; expira: number };
      const s = { token: j.token, expira: j.expira }; sessionStorage.setItem(CLAVE, JSON.stringify(s)); onEntrar(s);
    } catch { setMsg('No se pudo conectar con la API. Si estaba dormida, espera un minuto y vuelve a intentar.'); }
    finally { setOcupado(false); setClave(''); }
  }
  return (
    <main className="ad-login">
      <h1><Logo />admin</h1>
      <form onSubmit={enviar}>
        <label>Clave<input type="password" autoComplete="current-password" value={clave} onChange={(e) => setClave(e.target.value)} required /></label>
        <label>Código de 6 dígitos <small>(si activaste la verificación en dos pasos)</small>
          <input inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={codigo} onChange={(e) => setCodigo(e.target.value.replace(/\D/g, ''))} /></label>
        <button className="btn" type="submit" disabled={ocupado}>{ocupado ? 'Entrando...' : 'Entrar'}</button>
        <p role="status" className="ad-err">{msg}</p>
      </form>
    </main>
  );
}

function Opiniones({ s, onSalir }: { s: Sesion; onSalir: () => void }) {
  const [pag, setPag] = useState(0), [datos, setDatos] = useState<Pagina | null>(null), [err, setErr] = useState(''), [borrar, setBorrar] = useState<number | null>(null);
  const cargar = useCallback(async () => {
    try { setErr(''); setDatos((await (await pedir(s, `/opiniones?page=${pag}&size=20`)).json()) as Pagina); }
    catch (e) { if (e instanceof SesionVencida) onSalir(); else setErr('No se pudieron cargar las opiniones. Si la API estaba dormida, espera un minuto y actualiza.'); }
  }, [s, pag, onSalir]);
  useEffect(() => { void cargar(); }, [cargar]);
  useEffect(() => { const t = setTimeout(onSalir, Math.max(0, s.expira - Date.now())); return () => clearTimeout(t); }, [s, onSalir]);

  async function exportar() {
    try {
      const blob = await (await pedir(s, '/opiniones.csv')).blob();
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'opiniones.csv'; a.click(); URL.revokeObjectURL(a.href);
    } catch (e) { if (e instanceof SesionVencida) onSalir(); else setErr('No se pudo exportar.'); }
  }
  async function eliminar(id: number) {
    try { await pedir(s, `/opiniones/${id}`, { method: 'DELETE' }); setBorrar(null); void cargar(); }
    catch (e) { if (e instanceof SesionVencida) onSalir(); else setErr('No se pudo borrar.'); }
  }
  return (
    <main className="ad">
      <header>
        <h1><Logo />admin</h1>
        <div className="ad-acciones">
          {GRAFANA_URL && <a className="ad-btn" href={GRAFANA_URL} target="_blank" rel="noopener noreferrer"><BarChart3 aria-hidden="true" />Visitas y métricas</a>}
          <button type="button" className="ad-btn" onClick={() => void cargar()}><RefreshCw aria-hidden="true" />Actualizar</button>
          <button type="button" className="ad-btn" onClick={() => void exportar()}><Download aria-hidden="true" />Exportar CSV</button>
          <button type="button" className="ad-btn" onClick={onSalir}><LogOut aria-hidden="true" />Salir</button>
        </div>
      </header>
      <p className="ad-sub">{datos ? `${datos.page.totalElements} ${datos.page.totalElements === 1 ? "opinión" : "opiniones"}` : 'Cargando…'} · la sesión vence a las {new Date(s.expira).toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' })}</p>
      {err && <p className="ad-err" role="alert">{err}</p>}
      {datos?.content.length === 0 && <p className="empty">Todavía no hay opiniones.</p>}
      <ul className="ad-lista">
        {datos?.content.map((o) => (
          <li key={o.id}>
            <div className="ad-meta">
              <b>{fecha(o.creado)}</b>
              <span>{[o.programa, o.semestre && `sem. ${o.semestre}`, o.opcion && `opción ${o.opcion}`, o.combinaciones != null && `${o.combinaciones.toLocaleString('es-CO')} combinaciones`].filter(Boolean).join(' · ')}</span>
            </div>
            {PREGUNTAS.filter(([k]) => o[k]).map(([k, q]) => <p key={k}><small>{q}</small>{o[k]}</p>)}
            {o.contacto && <p className="ad-contacto"><small>Contacto</small>{o.contacto}</p>}
            <div className="ad-borrar">
              {borrar === o.id
                ? <><span>¿Borrar esta opinión y su contacto? No se puede deshacer.</span><button type="button" className="ad-btn ad-peligro" onClick={() => void eliminar(o.id)}>Sí, borrar</button><button type="button" className="ad-btn" onClick={() => setBorrar(null)}>Cancelar</button></>
                : <button type="button" className="ad-btn" onClick={() => setBorrar(o.id)}><Trash2 aria-hidden="true" />Borrar</button>}
            </div>
          </li>
        ))}
      </ul>
      {datos && datos.page.totalPages > 1 && (
        <nav className="ad-pag" aria-label="Páginas">
          <button type="button" className="ad-btn" disabled={pag === 0} onClick={() => setPag(pag - 1)}>Anterior</button>
          <span>{pag + 1} de {datos.page.totalPages}</span>
          <button type="button" className="ad-btn" disabled={pag >= datos.page.totalPages - 1} onClick={() => setPag(pag + 1)}>Siguiente</button>
        </nav>
      )}
    </main>
  );
}

export default function Admin() {
  const [s, setS] = useState<Sesion | null>(leer);
  const salir = useCallback(() => { sessionStorage.removeItem(CLAVE); setS(null); }, []);
  useEffect(() => { document.title = 'sincruce · admin'; }, []);
  return s ? <Opiniones s={s} onSalir={salir} /> : <Login onEntrar={setS} />;
}
