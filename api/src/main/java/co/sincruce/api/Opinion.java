package co.sincruce.api;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.Objects;
import java.util.stream.Stream;

@Entity
@Table(name = "opinion")
public class Opinion {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
    @Column(insertable = false, updatable = false) private Instant creado; // lo pone la base (default now())
    private String logro, confuso, falto, usarias, coincide, programa, semestre;
    private Integer opcion, combinaciones;
    // respuestas cerradas (V3)
    private String esSuyo, jornada, trabaja, logroOk, usariaOk, antes, fuente;
    private Integer facil;
    // filtros que tenía puestos (V3)
    private String prio, diasNo, sedeNo;
    private Integer desde, hasta, maxDias, maxHueco;

    protected Opinion() {}
    Opinion(OpinionRequest r) {
        logro = limpia(r.logro()); confuso = limpia(r.confuso()); falto = limpia(r.falto()); usarias = limpia(r.usarias()); coincide = limpia(r.coincide());
        esSuyo = r.esSuyo(); jornada = r.jornada(); trabaja = r.trabaja(); logroOk = r.logroOk(); facil = r.facil(); usariaOk = r.usariaOk(); antes = r.antes(); fuente = r.fuente();
        var c = r.contexto();
        if (c != null) { programa = c.programa(); semestre = c.semestre(); opcion = c.opcion(); combinaciones = c.combinaciones(); }
        var p = c == null ? null : c.prefs();
        if (p != null) { prio = p.prio(); diasNo = p.diasNo(); desde = p.desde(); hasta = p.hasta(); maxDias = p.maxDias(); maxHueco = p.maxHueco(); sedeNo = p.sedeNo(); }
    }
    static String limpia(String s) { return s == null ? "" : s.strip(); }

    /** Sin texto y sin respuesta cerrada no hay nada que leer (la base lo vuelve a exigir con un CHECK). */
    boolean vacia() {
        return Stream.of(logro, confuso, falto, usarias, coincide).allMatch(String::isEmpty)
                && Stream.of(esSuyo, jornada, trabaja, logroOk, facil, usariaOk, antes, fuente).allMatch(Objects::isNull);
    }

    public Long getId() { return id; } public Instant getCreado() { return creado; }
    public String getLogro() { return logro; } public String getConfuso() { return confuso; } public String getFalto() { return falto; }
    public String getUsarias() { return usarias; } public String getCoincide() { return coincide; }
    public String getPrograma() { return programa; } public String getSemestre() { return semestre; }
    public Integer getOpcion() { return opcion; } public Integer getCombinaciones() { return combinaciones; }
    public String getEsSuyo() { return esSuyo; } public String getJornada() { return jornada; } public String getTrabaja() { return trabaja; }
    public String getLogroOk() { return logroOk; } public Integer getFacil() { return facil; } public String getUsariaOk() { return usariaOk; }
    public String getAntes() { return antes; } public String getFuente() { return fuente; }
    public String getPrio() { return prio; } public String getDiasNo() { return diasNo; } public Integer getDesde() { return desde; } public Integer getHasta() { return hasta; }
    public Integer getMaxDias() { return maxDias; } public Integer getMaxHueco() { return maxHueco; } public String getSedeNo() { return sedeNo; }
}
