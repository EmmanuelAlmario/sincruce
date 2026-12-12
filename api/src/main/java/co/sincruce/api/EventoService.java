package co.sincruce.api;

import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.HexFormat;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

/**
 * Cuenta visitas sin cookies y sin guardar la IP. «visitante» = HMAC(secreto, día + IP + navegador), truncado:
 * sirve para contar visitantes distintos DENTRO de un día; al día siguiente el mismo visitante da otro valor, así que no se le puede seguir.
 */
@Service
class EventoService {
    private final JdbcTemplate jdbc; private final byte[] secreto;
    EventoService(JdbcTemplate jdbc, @Value("${sincruce.hash-secret:}") String s) {
        this.jdbc = jdbc;
        var k = new byte[32]; new SecureRandom().nextBytes(k); // sin SINCRUCE_HASH_SECRET, cambia en cada reinicio (solo cuenta menos bien)
        this.secreto = s.isBlank() ? k : s.getBytes(StandardCharsets.UTF_8);
    }

    void registrar(EventoRequest r, String ip, String navegador) {
        jdbc.update("INSERT INTO evento (tipo, visitante, programa, semestre, combinaciones) VALUES (?, ?, ?, ?, ?)",
                r.tipo(), visitante(ip, navegador), r.programa(), r.semestre(), r.combinaciones());
    }

    private String visitante(String ip, String ua) {
        try {
            var m = Mac.getInstance("HmacSHA256"); m.init(new SecretKeySpec(secreto, "HmacSHA256"));
            return HexFormat.of().formatHex(m.doFinal((LocalDate.now(ZoneOffset.UTC) + "|" + ip + "|" + (ua == null ? "" : ua)).getBytes(StandardCharsets.UTF_8)), 0, 8);
        } catch (java.security.GeneralSecurityException e) { throw new IllegalStateException(e); }
    }

    /** Los eventos se guardan 180 días; las opiniones no se borran solas. */
    @Scheduled(cron = "0 30 3 * * *")
    void limpiar() { jdbc.update("DELETE FROM evento WHERE creado < now() - interval '180 days'"); }
}
