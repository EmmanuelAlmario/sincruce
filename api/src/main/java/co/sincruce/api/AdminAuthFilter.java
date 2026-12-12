package co.sincruce.api;

import jakarta.servlet.FilterChain;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.Base64;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

/** Clave única para /api/admin/** (HTTP Basic, usuario «admin»). Sin SINCRUCE_ADMIN_PASSWORD el panel queda apagado. */
@Component
class AdminAuthFilter extends OncePerRequestFilter {
    private final byte[] esperado;
    AdminAuthFilter(@Value("${sincruce.admin-password:}") String clave) {
        esperado = clave.isBlank() ? null : ("admin:" + clave).getBytes(StandardCharsets.UTF_8);
    }
    @Override protected boolean shouldNotFilter(HttpServletRequest r) { return !r.getRequestURI().startsWith("/api/admin"); }

    @Override protected void doFilterInternal(HttpServletRequest req, HttpServletResponse res, FilterChain chain) throws IOException, jakarta.servlet.ServletException {
        if (esperado == null) { res.sendError(503, "Panel apagado: falta SINCRUCE_ADMIN_PASSWORD"); return; }
        var h = req.getHeader("Authorization");
        if (h != null && h.startsWith("Basic ")) {
            try {
                var dado = Base64.getDecoder().decode(h.substring(6));
                if (MessageDigest.isEqual(dado, esperado)) { chain.doFilter(req, res); return; } // comparación en tiempo constante
            } catch (IllegalArgumentException ignorada) { /* base64 inválido: cae al 401 */ }
        }
        res.setHeader("WWW-Authenticate", "Basic realm=\"sincruce\"");
        res.sendError(401);
    }
}
