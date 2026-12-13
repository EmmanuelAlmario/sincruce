package co.sincruce.api;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
class EventoController {
    private final EventoService servicio; private final PresenciaService presencia;
    EventoController(EventoService s, PresenciaService p) { servicio = s; presencia = p; }

    /** Lo que manda la app con cada latido: solo qué programa y semestre está mirando. */
    record LatidoRequest(@Size(max = 40) String programa, @Size(max = 4) String semestre) {}

    @PostMapping("/api/eventos") @ResponseStatus(HttpStatus.NO_CONTENT)
    void registrar(@Valid @RequestBody EventoRequest r, HttpServletRequest req) { servicio.registrar(r, req.getRemoteAddr(), req.getHeader("User-Agent")); }

    /** «Sigo en la página». No se guarda en la base: solo alimenta el contador en vivo del panel. */
    @PostMapping("/api/latido") @ResponseStatus(HttpStatus.NO_CONTENT)
    void latir(@Valid @RequestBody LatidoRequest r, HttpServletRequest req) {
        presencia.latir(servicio.visitante(req.getRemoteAddr(), req.getHeader("User-Agent")), r.programa(), r.semestre(), System.currentTimeMillis());
    }
}
