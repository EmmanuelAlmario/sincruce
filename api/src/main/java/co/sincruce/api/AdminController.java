package co.sincruce.api;

import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.List;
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
    private final OpinionService servicio;
    AdminController(OpinionService s) { servicio = s; }

    record Item(Long id, Instant creado, String logro, String confuso, String falto, String usarias, String coincide, String programa, String semestre, Integer opcion, Integer combinaciones, String contacto) {
        static Item de(OpinionService.Fila f) {
            var o = f.opinion();
            return new Item(o.getId(), o.getCreado(), o.getLogro(), o.getConfuso(), o.getFalto(), o.getUsarias(), o.getCoincide(), o.getPrograma(), o.getSemestre(), o.getOpcion(), o.getCombinaciones(), f.contacto());
        }
    }

    @GetMapping("/opiniones")
    PagedModel<Item> listar(@PageableDefault(size = 50, sort = "creado", direction = Sort.Direction.DESC) Pageable p) { return new PagedModel<>(servicio.listar(p).map(Item::de)); }

    @DeleteMapping("/opiniones/{id}") @ResponseStatus(HttpStatus.NO_CONTENT)
    void borrar(@PathVariable long id) { servicio.borrar(id); }

    @GetMapping(value = "/opiniones.csv", produces = "text/csv")
    ResponseEntity<byte[]> csv() {
        var cab = "id,creado,programa,semestre,opcion,combinaciones,logro,confuso,falto,usarias,coincide,contacto\n";
        var filas = servicio.todas().stream().map(Item::de).map(i -> String.join(",", celda(i.id()), celda(i.creado()), celda(i.programa()), celda(i.semestre()), celda(i.opcion()), celda(i.combinaciones()),
                celda(i.logro()), celda(i.confuso()), celda(i.falto()), celda(i.usarias()), celda(i.coincide()), celda(i.contacto()))).collect(Collectors.joining("\n"));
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
