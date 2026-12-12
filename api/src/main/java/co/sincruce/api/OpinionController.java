package co.sincruce.api;

import jakarta.validation.Valid;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
class OpinionController {
    private final OpinionService servicio;
    OpinionController(OpinionService s) { servicio = s; }

    @PostMapping("/api/opiniones") @ResponseStatus(HttpStatus.CREATED)
    Map<String, Long> crear(@Valid @RequestBody OpinionRequest r) { return Map.of("id", servicio.guardar(r)); }

    @GetMapping("/api/salud")
    Map<String, String> salud() { return Map.of("estado", "ok"); }
}
