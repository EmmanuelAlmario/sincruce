package co.sincruce.api;

import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.concurrent.ConcurrentHashMap;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;

/**
 * Quién está en la página ahora. La app manda un latido cada minuto mientras la pestaña se ve; aquí se guarda solo
 * el último latido de cada visitante (el mismo hash anónimo de EventoService), en memoria y nunca en la base.
 * Quien no late en VENTANA_MS ya no cuenta.
 * shortcut: memoria de una sola instancia (se pierde al reiniciar y no se comparte); si la API corre en varias instancias, pasar a Redis o a la base.
 */
@Service
class PresenciaService {
    static final long VENTANA_MS = 150_000; // dos latidos y medio: tolera un latido perdido
    static final int TOPE = 5_000;          // techo de memoria si alguien manda latidos falsos en masa
    record Latido(long ms, String programa, String semestre) {}
    record PorPrograma(String programa, String semestre, long personas) {}
    record Resumen(long ahora, List<PorPrograma> detalle) {}

    private final Map<String, Latido> vistos = new ConcurrentHashMap<>();

    void latir(String visitante, String programa, String semestre, long ahoraMs) {
        if (vistos.size() >= TOPE) purgar(ahoraMs);
        if (vistos.size() < TOPE || vistos.containsKey(visitante)) vistos.put(visitante, new Latido(ahoraMs, programa, semestre));
    }

    Resumen resumen(long ahoraMs) {
        purgar(ahoraMs);
        var vivos = List.copyOf(vistos.values());
        var detalle = vivos.stream().collect(Collectors.groupingBy(l -> Objects.toString(l.programa(), "") + "|" + Objects.toString(l.semestre(), ""), Collectors.counting()))
                .entrySet().stream().map(e -> { var p = e.getKey().split("\\|", -1); return new PorPrograma(p[0].isEmpty() ? null : p[0], p[1].isEmpty() ? null : p[1], e.getValue()); })
                .sorted(Comparator.comparingLong(PorPrograma::personas).reversed()).toList();
        return new Resumen(vivos.size(), detalle);
    }

    private void purgar(long ahoraMs) { vistos.values().removeIf(l -> ahoraMs - l.ms() > VENTANA_MS); }
}
