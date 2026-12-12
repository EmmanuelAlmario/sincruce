import { Logo } from './Marca.tsx';

// Teléfono de pie: la app está pensada para verse de lado, así que esta es la única pantalla.
export function Girar({ onForzar }: { onForzar: () => void }) {
  return (
    <main className="girar">
      <p className="marca"><Logo />sincruce</p>
      <svg className="tel" viewBox="0 0 100 100" aria-hidden="true">
        <rect x="29" y="8" width="42" height="84" rx="9" fill="#fff" stroke="#2F257F" strokeWidth="5" />
        <rect x="36" y="22" width="12" height="26" rx="3" fill="#2F257F" /><rect x="52" y="22" width="12" height="16" rx="3" fill="#00B3DE" />
        <rect x="36" y="52" width="28" height="12" rx="3" fill="#C9C5EE" /><rect x="36" y="68" width="18" height="12" rx="3" fill="#E2F4EC" />
      </svg>
      <h1>Gira el teléfono</h1>
      <p>sincruce se ve de lado: así la semana completa cabe en la pantalla. Si no gira, desbloquea la rotación de tu teléfono.</p>
      <button type="button" className="link" onClick={onForzar}>Mi rotación está bloqueada: seguir en vertical</button>
    </main>
  );
}
