package co.sincruce.api;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.CorsRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

/** Solo el sitio de sincruce puede enviar opiniones desde el navegador. SINCRUCE_CORS_ORIGIN admite varios, separados por coma. */
@Configuration
class CorsConfig implements WebMvcConfigurer {
    private final String[] origenes;
    CorsConfig(@Value("${sincruce.cors-origin}") String o) { origenes = o.split("\\s*,\\s*"); }
    @Override public void addCorsMappings(CorsRegistry r) { r.addMapping("/api/opiniones").allowedOrigins(origenes).allowedMethods("POST").allowedHeaders("Content-Type").maxAge(3600); }
}
