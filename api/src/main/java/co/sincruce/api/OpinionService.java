package co.sincruce.api;

import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
class OpinionService {
    private final OpinionRepository opiniones; private final ContactoRepository contactos;
    OpinionService(OpinionRepository o, ContactoRepository c) { opiniones = o; contactos = c; }

    /** Fila para el panel: la opinión más el contacto, si lo dejó. */
    record Fila(Opinion opinion, String contacto) {}

    @Transactional
    long guardar(OpinionRequest r) {
        var o = new Opinion(r);
        if (o.getLogro().isEmpty() && o.getConfuso().isEmpty() && o.getFalto().isEmpty() && o.getUsarias().isEmpty() && o.getCoincide().isEmpty())
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Escribe al menos una respuesta.");
        o = opiniones.save(o);
        var c = Opinion.limpia(r.contacto());
        if (!c.isEmpty()) contactos.save(new Contacto(o.getId(), c));
        return o.getId();
    }

    @Transactional(readOnly = true)
    Page<Fila> listar(Pageable p) {
        Page<Opinion> pag = opiniones.findAll(p);
        Map<Long, String> cs = contactos.findAllById(pag.map(Opinion::getId).getContent()).stream().collect(Collectors.toMap(Contacto::getOpinionId, Contacto::getValor));
        return pag.map(o -> new Fila(o, cs.get(o.getId())));
    }

    @Transactional
    void borrar(long id) {
        if (!opiniones.existsById(id)) throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        opiniones.deleteById(id); // el contacto se va con ella (ON DELETE CASCADE)
        org.slf4j.LoggerFactory.getLogger(OpinionService.class).info("Admin: opinión {} borrada", id);
    }

    @Transactional(readOnly = true)
    List<Fila> todas() {
        Map<Long, String> cs = contactos.findAll().stream().collect(Collectors.toMap(Contacto::getOpinionId, Contacto::getValor));
        return opiniones.findAll(org.springframework.data.domain.Sort.by("creado").descending()).stream().map(o -> new Fila(o, cs.get(o.getId()))).toList();
    }
}
