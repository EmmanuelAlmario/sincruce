package co.sincruce.api;

import jakarta.validation.Valid;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;

/** Lo que envía la pantalla. Todo es opcional salvo que debe haber al menos una respuesta (se revisa en el servicio). */
public record OpinionRequest(
        @Size(max = 1000) String logro, @Size(max = 1000) String confuso, @Size(max = 1000) String falto,
        @Size(max = 1000) String usarias, @Size(max = 1000) String coincide, @Size(max = 120) String contacto,
        @Valid Contexto contexto) {
    public record Contexto(@Size(max = 40) String programa, @Size(max = 4) String semestre, @PositiveOrZero Integer opcion, @PositiveOrZero Integer combinaciones) {}
}
