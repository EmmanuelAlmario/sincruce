package co.sincruce.api;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.CorsRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

/** Solo el sitio de sincruce puede llamar a la API desde el navegador. SINCRUCE_CORS_ORIGIN admite varios, separados por coma.
 *  El panel no vive en el sitio publicado: corre en la máquina de Ema (npm run admin), así que /api/admin solo acepta SINCRUCE_ADMIN_ORIGIN. */
@Configuration
class CorsConfig implements WebMvcConfigurer {
    private final String[] origenes, admin;
    CorsConfig(@Value("${sincruce.cors-origin}") String o, @Value("${sincruce.admin-origin}") String a) { origenes = o.split("\\s*,\\s*"); admin = a.split("\\s*,\\s*"); }
    @Override public void addCorsMappings(CorsRegistry r) {
        r.addMapping("/api/opiniones").allowedOrigins(origenes).allowedMethods("POST").allowedHeaders("Content-Type").maxAge(3600);
        r.addMapping("/api/eventos").allowedOrigins(origenes).allowedMethods("POST").allowedHeaders("Content-Type").maxAge(3600);
        r.addMapping("/api/latido").allowedOrigins(origenes).allowedMethods("POST").allowedHeaders("Content-Type").maxAge(3600);
        r.addMapping("/api/admin/**").allowedOrigins(admin).allowedMethods("GET", "POST", "DELETE").allowedHeaders("Content-Type", "Authorization").maxAge(600);
    }
}
