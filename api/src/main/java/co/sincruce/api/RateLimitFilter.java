package co.sincruce.api;

import jakarta.servlet.FilterChain;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.ArrayDeque;
import java.util.HashMap;
import java.util.Map;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

/**
 * Tope de envíos por IP en la última hora, por ruta. shortcut: vive en la memoria de UNA instancia (se reinicia al dormirse o redesplegar);
 * con varias instancias, pasar el conteo a la base o a un Redis.
 */
@Component
class RateLimitFilter extends OncePerRequestFilter {
    private static final long HORA = 3_600_000L;
    private final Map<String, Integer> topes; private final Map<String, ArrayDeque<Long>> envios = new HashMap<>();
    RateLimitFilter(@Value("${sincruce.rate-limit-por-hora:5}") int opiniones, @Value("${sincruce.rate-limit-eventos:300}") int eventos) {
        topes = Map.of("/api/opiniones", opiniones, "/api/eventos", eventos, "/api/admin/login", 30);
    }

    @Override protected boolean shouldNotFilter(HttpServletRequest r) { return !(r.getMethod().equals("POST") && topes.containsKey(r.getRequestURI())); }

    @Override protected void doFilterInternal(HttpServletRequest req, HttpServletResponse res, FilterChain chain) throws IOException, jakarta.servlet.ServletException {
        long ahora = System.currentTimeMillis(); boolean permitido; int tope = topes.get(req.getRequestURI());
        synchronized (envios) {
            if (envios.size() > 10_000) envios.clear(); // cota de memoria
            var q = envios.computeIfAbsent(req.getRequestURI() + "|" + req.getRemoteAddr(), k -> new ArrayDeque<>());
            while (!q.isEmpty() && ahora - q.peekFirst() > HORA) q.pollFirst();
            permitido = q.size() < tope; if (permitido) q.addLast(ahora);
        }
        if (permitido) chain.doFilter(req, res); else { res.setHeader("Retry-After", "3600"); res.sendError(429, "Demasiados envíos. Intenta más tarde."); }
    }
}
