package co.sincruce.api;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.postgresql.PostgreSQLContainer;

/** Con 2FA activado y sesiones de 1 minuto. PostgreSQL real en contenedor. */
@Testcontainers
@SpringBootTest(properties = {"sincruce.admin-password=una-clave-larga-de-prueba", "sincruce.admin-totp-secret=GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ", "sincruce.session-secret=secreto-fijo-para-la-prueba"})
@AutoConfigureMockMvc
class AdminSecurityTest {
    @Container @ServiceConnection static PostgreSQLContainer pg = new PostgreSQLContainer("postgres:17");
    @Autowired MockMvc mvc; @Autowired JdbcTemplate jdbc;

    String login(String clave, String codigo) { return "{\"clave\":\"" + clave + "\",\"codigo\":\"" + codigo + "\"}"; }
    String codigoAhora(long desfasePasos) { return Totp.codigo(TotpTest.RFC, System.currentTimeMillis() / 1000 / 30 + desfasePasos); }

    @Test void eventosAceptaLosTiposConocidosYRechazaElResto() throws Exception {
        mvc.perform(post("/api/eventos").contentType(MediaType.APPLICATION_JSON).content("{\"tipo\":\"visita\"}")).andExpect(status().isNoContent());
        mvc.perform(post("/api/eventos").contentType(MediaType.APPLICATION_JSON).content("{\"tipo\":\"horarios\",\"programa\":\"TDSOF_2022\",\"semestre\":\"1\",\"combinaciones\":74918}")).andExpect(status().isNoContent());
        mvc.perform(post("/api/eventos").contentType(MediaType.APPLICATION_JSON).content("{\"tipo\":\"<script>\"}")).andExpect(status().isBadRequest());
        mvc.perform(post("/api/eventos").contentType(MediaType.APPLICATION_JSON).content("{}")).andExpect(status().isBadRequest());
        var fila = jdbc.queryForMap("SELECT visitante, programa FROM evento WHERE tipo = 'horarios'");
        assertThat(fila.get("visitante").toString().trim()).hasSize(16).doesNotContain("127.0.0.1"); // no se guarda la IP
    }

    @Test void respondeConCabecerasDeSeguridad() throws Exception {
        mvc.perform(get("/api/salud")).andExpect(header().string("X-Content-Type-Options", "nosniff")).andExpect(header().string("X-Frame-Options", "DENY"))
                .andExpect(header().exists("Strict-Transport-Security")).andExpect(header().string("Content-Security-Policy", "default-src 'none'; frame-ancestors 'none'"));
        mvc.perform(get("/api/admin/opiniones")).andExpect(status().isUnauthorized()).andExpect(header().string("Cache-Control", "no-store"));
    }

    @Test void flujoDeEntradaConDobleFactorTokenFalsoBorradoYBloqueo() throws Exception {
        // sin código de 2FA o con clave mala: no entra
        mvc.perform(post("/api/admin/login").contentType(MediaType.APPLICATION_JSON).content(login("una-clave-larga-de-prueba", ""))).andExpect(status().isUnauthorized());
        // clave y código correctos: entra
        var ok = mvc.perform(post("/api/admin/login").contentType(MediaType.APPLICATION_JSON).content(login("una-clave-larga-de-prueba", codigoAhora(0)))).andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        var token = ok.replaceAll(".*\"token\":\"([^\"]+)\".*", "$1");
        mvc.perform(get("/api/admin/opiniones").header("Authorization", "Bearer " + token)).andExpect(status().isOk());
        // el mismo código no sirve dos veces
        mvc.perform(post("/api/admin/login").contentType(MediaType.APPLICATION_JSON).content(login("una-clave-larga-de-prueba", codigoAhora(0)))).andExpect(status().isUnauthorized());
        // token alterado (cambia un carácter de la firma) o sin firma: no pasa
        var roto = token.substring(0, token.length() - 1) + (token.endsWith("A") ? "B" : "A");
        mvc.perform(get("/api/admin/opiniones").header("Authorization", "Bearer " + roto)).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/admin/opiniones").header("Authorization", "Bearer " + token.substring(0, token.indexOf('.')))).andExpect(status().isUnauthorized());
        // borrar una opinión: 204 y luego 404
        mvc.perform(post("/api/opiniones").contentType(MediaType.APPLICATION_JSON).content("{\"logro\":\"para borrar\",\"contacto\":\"x@y.co\"}")).andExpect(status().isCreated());
        long id = jdbc.queryForObject("SELECT id FROM opinion WHERE logro = 'para borrar'", Long.class);
        mvc.perform(delete("/api/admin/opiniones/" + id)).andExpect(status().isUnauthorized());
        mvc.perform(delete("/api/admin/opiniones/" + id).header("Authorization", "Bearer " + token)).andExpect(status().isNoContent());
        mvc.perform(delete("/api/admin/opiniones/" + id).header("Authorization", "Bearer " + token)).andExpect(status().isNotFound());
        assertThat(jdbc.queryForObject("SELECT count(*) FROM opinion_contacto WHERE opinion_id = ?", Integer.class, id)).isZero(); // el contacto se fue con ella
        // fallos seguidos: bloqueo
        for (int i = 0; i < 4; i++) mvc.perform(post("/api/admin/login").contentType(MediaType.APPLICATION_JSON).content(login("mala-clave-mala", "000000"))).andExpect(status().isUnauthorized());
        mvc.perform(post("/api/admin/login").contentType(MediaType.APPLICATION_JSON).content(login("una-clave-larga-de-prueba", codigoAhora(1)))).andExpect(status().isTooManyRequests());
    }
}
