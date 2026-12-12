package co.sincruce.api;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Size;
import org.springframework.web.bind.annotation.*;

@RestController
class AdminLoginController {
    record LoginRequest(@Size(max = 200) String clave, @Size(max = 10) String codigo) {}
    record LoginRespuesta(String token, long expira) {}
    private final AdminSesion sesion;
    AdminLoginController(AdminSesion s) { sesion = s; }

    @PostMapping("/api/admin/login")
    LoginRespuesta entrar(@Valid @RequestBody LoginRequest r, HttpServletRequest req) {
        var t = sesion.entrar(req.getRemoteAddr(), r.clave(), r.codigo());
        return new LoginRespuesta(t.valor(), t.expira());
    }
}
