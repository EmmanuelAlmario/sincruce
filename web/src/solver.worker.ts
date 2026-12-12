// El cálculo corre aquí para que la pantalla no se congele (llega a ~1 s con 6 materias).
import { resolver, type Clase, type Opciones } from './solver.ts';
self.onmessage = (e: MessageEvent<{ opciones: Clase[][]; params: Opciones }>) => {
  self.postMessage(resolver(e.data.opciones, e.data.params));
};
