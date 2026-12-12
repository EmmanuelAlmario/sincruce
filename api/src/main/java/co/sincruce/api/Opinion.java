package co.sincruce.api;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "opinion")
public class Opinion {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
    @Column(insertable = false, updatable = false) private Instant creado; // lo pone la base (default now())
    private String logro, confuso, falto, usarias, coincide, programa, semestre;
    private Integer opcion, combinaciones;

    protected Opinion() {}
    Opinion(OpinionRequest r) {
        logro = limpia(r.logro()); confuso = limpia(r.confuso()); falto = limpia(r.falto()); usarias = limpia(r.usarias()); coincide = limpia(r.coincide());
        programa = r.contexto() == null ? null : r.contexto().programa(); semestre = r.contexto() == null ? null : r.contexto().semestre();
        opcion = r.contexto() == null ? null : r.contexto().opcion(); combinaciones = r.contexto() == null ? null : r.contexto().combinaciones();
    }
    static String limpia(String s) { return s == null ? "" : s.strip(); }

    public Long getId() { return id; } public Instant getCreado() { return creado; }
    public String getLogro() { return logro; } public String getConfuso() { return confuso; } public String getFalto() { return falto; }
    public String getUsarias() { return usarias; } public String getCoincide() { return coincide; }
    public String getPrograma() { return programa; } public String getSemestre() { return semestre; }
    public Integer getOpcion() { return opcion; } public Integer getCombinaciones() { return combinaciones; }
}
