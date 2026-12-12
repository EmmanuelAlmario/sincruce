package co.sincruce.api;

import jakarta.servlet.FilterChain;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

/** Todo /api/admin/** (salvo el login y las consultas previas de CORS) exige «Authorization: Bearer <token>». */
@Component
class AdminAuthFilter extends OncePerRequestFilter {
    private final AdminSesion sesion;
    AdminAuthFilter(AdminSesion s) { sesion = s; }

    @Override protected boolean shouldNotFilter(HttpServletRequest r) {
        var u = r.getRequestURI();
        return !u.startsWith("/api/admin") || u.equals("/api/admin/login") || r.getMethod().equals("OPTIONS");
    }

    @Override protected void doFilterInternal(HttpServletRequest req, HttpServletResponse res, FilterChain chain) throws IOException, jakarta.servlet.ServletException {
        if (!sesion.activo()) { res.sendError(503, "Panel apagado."); return; }
        var h = req.getHeader("Authorization");
        if (h != null && h.startsWith("Bearer ") && sesion.valido(h.substring(7))) { chain.doFilter(req, res); return; }
        res.sendError(401);
    }
}
