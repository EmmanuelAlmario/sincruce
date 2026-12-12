package co.sincruce.api;

import jakarta.persistence.*;

@Entity
@Table(name = "opinion_contacto")
public class Contacto {
    @Id @Column(name = "opinion_id") private Long opinionId;
    private String valor;
    protected Contacto() {}
    Contacto(Long opinionId, String valor) { this.opinionId = opinionId; this.valor = valor; }
    public Long getOpinionId() { return opinionId; } public String getValor() { return valor; }
}
