package co.sincruce.api;

import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.data.web.PagedModel;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.data.domain.Sort;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;

/** Lectura de las opiniones, protegida por AdminAuthFilter. */
@RestController
@RequestMapping("/api/admin")
class AdminController {
    private final OpinionService servicio; private final PresenciaService presencia;
    AdminController(OpinionService s, PresenciaService p) { servicio = s; presencia = p; }

    /** Personas en la página ahora, y qué programa y semestre está mirando cada grupo. */
    @GetMapping("/presencia")
    PresenciaService.Resumen presencia() { return presencia.resumen(System.currentTimeMillis()); }

    record Item(Long id, Instant creado, String logro, String confuso, String falto, String usarias, String coincide, String programa, String semestre, Integer opcion, Integer combinaciones,
                String esSuyo, String jornada, String trabaja, String logroOk, Integer facil, String usariaOk, String antes, String fuente,
                String prio, String diasNo, Integer desde, Integer hasta, Integer maxDias, Integer maxHueco, String sedeNo, String contacto) {
        static Item de(OpinionService.Fila f) {
            var o = f.opinion();
            return new Item(o.getId(), o.getCreado(), o.getLogro(), o.getConfuso(), o.getFalto(), o.getUsarias(), o.getCoincide(), o.getPrograma(), o.getSemestre(), o.getOpcion(), o.getCombinaciones(),
                    o.getEsSuyo(), o.getJornada(), o.getTrabaja(), o.getLogroOk(), o.getFacil(), o.getUsariaOk(), o.getAntes(), o.getFuente(),
                    o.getPrio(), o.getDiasNo(), o.getDesde(), o.getHasta(), o.getMaxDias(), o.getMaxHueco(), o.getSedeNo(), f.contacto());
        }
    }

    /** Columnas del CSV, en orden: primero lo que se cuenta, luego los filtros y al final el texto libre. */
    static final List<Map.Entry<String, Function<Item, Object>>> COLUMNAS = List.of(
            Map.entry("id", Item::id), Map.entry("creado", Item::creado), Map.entry("programa", Item::programa), Map.entry("semestre", Item::semestre),
            Map.entry("opcion", Item::opcion), Map.entry("combinaciones", Item::combinaciones),
            Map.entry("es_suyo", Item::esSuyo), Map.entry("jornada", Item::jornada), Map.entry("trabaja", Item::trabaja), Map.entry("logro_ok", Item::logroOk),
            Map.entry("facil", Item::facil), Map.entry("usaria_ok", Item::usariaOk), Map.entry("antes", Item::antes), Map.entry("fuente", Item::fuente),
            Map.entry("prio", Item::prio), Map.entry("dias_no", Item::diasNo), Map.entry("desde", Item::desde), Map.entry("hasta", Item::hasta),
            Map.entry("max_dias", Item::maxDias), Map.entry("max_hueco", Item::maxHueco), Map.entry("sede_no", Item::sedeNo),
            Map.entry("logro", Item::logro), Map.entry("confuso", Item::confuso), Map.entry("falto", Item::falto), Map.entry("usarias", Item::usarias),
            Map.entry("coincide", Item::coincide), Map.entry("contacto", Item::contacto));

    @GetMapping("/opiniones")
    PagedModel<Item> listar(@PageableDefault(size = 50, sort = "creado", direction = Sort.Direction.DESC) Pageable p) { return new PagedModel<>(servicio.listar(p).map(Item::de)); }

    @DeleteMapping("/opiniones/{id}") @ResponseStatus(HttpStatus.NO_CONTENT)
    void borrar(@PathVariable long id) { servicio.borrar(id); }

    @GetMapping(value = "/opiniones.csv", produces = "text/csv")
    ResponseEntity<byte[]> csv() {
        var cab = COLUMNAS.stream().map(Map.Entry::getKey).collect(Collectors.joining(",")) + "\n";
        var filas = servicio.todas().stream().map(Item::de)
                .map(i -> COLUMNAS.stream().map(c -> celda(c.getValue().apply(i))).collect(Collectors.joining(","))).collect(Collectors.joining("\n"));
        return ResponseEntity.ok().header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=opiniones.csv")
                .contentType(new MediaType("text", "csv", StandardCharsets.UTF_8)).body((cab + filas + "\n").getBytes(StandardCharsets.UTF_8));
    }

    /** CSV con comillas; si empieza con = + - @ se antepone ' para que una hoja de cálculo no lo ejecute como fórmula. */
    static String celda(Object v) {
        var s = v == null ? "" : v.toString();
        if (!s.isEmpty() && "=+-@\t\r".indexOf(s.charAt(0)) >= 0 && !(v instanceof Number)) s = "'" + s;
        return "\"" + s.replace("\"", "\"\"") + "\"";
    }
}
