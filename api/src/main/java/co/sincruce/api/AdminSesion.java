package co.sincruce.api;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.util.Base64;
import java.util.HashMap;
import java.util.Map;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

/**
 * Entrada del administrador: clave (mínimo 12 caracteres) y, si hay SINCRUCE_ADMIN_TOTP_SECRET, un código de 6 dígitos.
 * Entrega un token firmado de vida corta; no hay cookies, así que no hay CSRF. Tras 5 fallos seguidos la IP queda bloqueada 15 minutos.
 * shortcut: los bloqueos y el paso TOTP usado viven en la memoria de una instancia; con varias instancias, pasarlos a la base.
 */
@Service
class AdminSesion {
    private static final Logger log = LoggerFactory.getLogger(AdminSesion.class);
    private static final long BLOQUEO_MS = 15 * 60_000L; private static final int MAX_FALLOS = 5;
    record Token(String valor, long expira) {}
    private record Fallos(int n, long hasta) {}

    private final byte[] clave, totp, llave; private final long ttlMs;
    private final Map<String, Fallos> fallos = new HashMap<>(); private long ultimoPaso = -1;

    AdminSesion(@Value("${sincruce.admin-password:}") String pw, @Value("${sincruce.admin-totp-secret:}") String totp,
                @Value("${sincruce.session-secret:}") String secreto, @Value("${sincruce.session-minutes:60}") int minutos) {
        if (!pw.isBlank() && pw.length() < 12) log.warn("SINCRUCE_ADMIN_PASSWORD tiene menos de 12 caracteres: el panel queda apagado.");
        this.clave = pw.length() >= 12 ? sha256(pw) : null;
        this.totp = totp.isBlank() ? null : Totp.base32(totp);
        var k = new byte[32]; new SecureRandom().nextBytes(k); // sin SINCRUCE_SESSION_SECRET, las sesiones se cierran al reiniciar
        this.llave = secreto.isBlank() ? k : secreto.getBytes(StandardCharsets.UTF_8);
        this.ttlMs = minutos * 60_000L;
    }

    boolean activo() { return clave != null; }

    Token entrar(String ip, String pw, String codigo) {
        if (!activo()) throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Panel apagado.");
        var ahora = System.currentTimeMillis();
        synchronized (fallos) {
            var f = fallos.get(ip);
            if (f != null && f.hasta > ahora) throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS, "Demasiados intentos. Espera unos minutos.");
            // Se evalúan las dos comprobaciones siempre: la respuesta no dice cuál falló.
            boolean okClave = MessageDigest.isEqual(sha256(pw == null ? "" : pw), clave);
            long paso = totp == null ? 0 : Totp.verificar(totp, codigo, ahora / 1000, ultimoPaso);
            if (okClave && paso >= 0 && (totp != null ? paso > ultimoPaso : true)) {
                if (totp != null) ultimoPaso = paso;
                fallos.remove(ip); log.info("Admin: entrada correcta");
                return nuevo(ahora);
            }
            int n = (f == null ? 0 : f.n) + 1;
            fallos.put(ip, n >= MAX_FALLOS ? new Fallos(0, ahora + BLOQUEO_MS) : new Fallos(n, 0));
            if (fallos.size() > 10_000) fallos.clear();
            log.warn("Admin: intento fallido ({} de {})", n, MAX_FALLOS);
        }
        try { Thread.sleep(400); } catch (InterruptedException e) { Thread.currentThread().interrupt(); } // frena la fuerza bruta
        throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Credenciales inválidas.");
    }

    private Token nuevo(long ahora) {
        long exp = ahora + ttlMs;
        var p = Base64.getUrlEncoder().withoutPadding().encodeToString(Long.toString(exp).getBytes(StandardCharsets.UTF_8));
        return new Token(p + "." + firma(p), exp);
    }

    boolean valido(String token) {
        if (!activo() || token == null) return false;
        int i = token.indexOf('.'); if (i < 1) return false;
        var p = token.substring(0, i);
        if (!MessageDigest.isEqual(firma(p).getBytes(StandardCharsets.UTF_8), token.substring(i + 1).getBytes(StandardCharsets.UTF_8))) return false;
        try { return Long.parseLong(new String(Base64.getUrlDecoder().decode(p), StandardCharsets.UTF_8)) > System.currentTimeMillis(); }
        catch (IllegalArgumentException e) { return false; }
    }

    private String firma(String p) {
        try { var m = Mac.getInstance("HmacSHA256"); m.init(new SecretKeySpec(llave, "HmacSHA256")); return Base64.getUrlEncoder().withoutPadding().encodeToString(m.doFinal(p.getBytes(StandardCharsets.UTF_8))); }
        catch (java.security.GeneralSecurityException e) { throw new IllegalStateException(e); }
    }
    private static byte[] sha256(String s) { try { return MessageDigest.getInstance("SHA-256").digest(s.getBytes(StandardCharsets.UTF_8)); } catch (java.security.NoSuchAlgorithmException e) { throw new IllegalStateException(e); } }
}
