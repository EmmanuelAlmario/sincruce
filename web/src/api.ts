// VITE_API_URL: dirección de la API (api/). En desarrollo apunta al puerto 8080; en producción se pone al construir.
export const API_URL: string = import.meta.env.VITE_API_URL ?? (import.meta.env.DEV ? 'http://localhost:8080' : '');
