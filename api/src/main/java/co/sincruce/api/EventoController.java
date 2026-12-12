package co.sincruce.api;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
class EventoController {
    private final EventoService servicio;
    EventoController(EventoService s) { servicio = s; }

    @PostMapping("/api/eventos") @ResponseStatus(HttpStatus.NO_CONTENT)
    void registrar(@Valid @RequestBody EventoRequest r, HttpServletRequest req) { servicio.registrar(r, req.getRemoteAddr(), req.getHeader("User-Agent")); }
}
