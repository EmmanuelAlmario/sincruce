package co.sincruce.api;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;

/** Un evento de uso. Sin texto libre: solo un tipo de la lista y datos del horario. */
public record EventoRequest(
        @NotNull @Pattern(regexp = "visita|horarios|recorrido_fin|recorrido_salto|copiar") String tipo,
        @Size(max = 40) String programa, @Size(max = 4) String semestre, @PositiveOrZero Integer combinaciones) {}
