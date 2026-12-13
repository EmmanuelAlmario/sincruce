package co.sincruce.api;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;

/** Lo que envía la pantalla. Todo es opcional salvo que debe haber al menos una respuesta (se revisa en el servicio).
 *  Las respuestas cerradas solo aceptan los valores de la lista; la base repite los mismos CHECK (V3__encuesta.sql). */
public record OpinionRequest(
        @Size(max = 1000) String logro, @Size(max = 1000) String confuso, @Size(max = 1000) String falto,
        @Size(max = 1000) String usarias, @Size(max = 1000) String coincide, @Size(max = 120) String contacto,
        @Pattern(regexp = "si|no") String esSuyo,
        @Pattern(regexp = "diurna|nocturna|nose") String jornada,
        @Pattern(regexp = "no|dia|noche|turnos") String trabaja,
        @Pattern(regexp = "si|masomenos|no") String logroOk,
        @Min(1) @Max(5) Integer facil,
        @Pattern(regexp = "si|talvez|no") String usariaOk,
        @Pattern(regexp = "lt30|30a60|1a2h|gt2h") String antes,
        @Pattern(regexp = "estado|companero|grupo|otro") String fuente,
        @Valid Contexto contexto) {
    public record Contexto(@Size(max = 40) String programa, @Size(max = 4) String semestre, @PositiveOrZero Integer opcion, @PositiveOrZero Integer combinaciones,
                           @Valid Prefs prefs) {}
    /** Los filtros que tenía puestos (Panel.tsx). Minutos desde 00:00; días 0=lunes..5=sábado. */
    public record Prefs(@Pattern(regexp = "eq|hu|di|ta") String prio, @Pattern(regexp = "([0-5](,[0-5])*)?") @Size(max = 11) String diasNo,
                        @Min(0) @Max(1440) Integer desde, @Min(0) @Max(1440) Integer hasta, @Min(0) @Max(6) Integer maxDias,
                        @Min(0) @Max(1440) Integer maxHueco, @Pattern(regexp = "[A-Za-z0-9,]*") @Size(max = 60) String sedeNo) {}
}
