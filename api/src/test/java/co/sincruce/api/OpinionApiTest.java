package co.sincruce.api;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.postgresql.PostgreSQLContainer;

/** Contra un PostgreSQL real en contenedor (no una base simulada). */
@Testcontainers
@SpringBootTest(properties = {"sincruce.admin-password=clave-de-prueba", "sincruce.rate-limit-por-hora=1000"})
@AutoConfigureMockMvc
class OpinionApiTest {
    @Container @ServiceConnection static PostgreSQLContainer pg = new PostgreSQLContainer("postgres:17");
    @Autowired MockMvc mvc;
    @Autowired OpinionRepository opiniones;
    String token() throws Exception {
        var r = mvc.perform(post("/api/admin/login").contentType(MediaType.APPLICATION_JSON).content("{\"clave\":\"clave-de-prueba\"}")).andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        return "Bearer " + r.replaceAll(".*\"token\":\"([^\"]+)\".*", "$1");
    }

    String json(String s) { return s; }

    @Test void guardaUnaOpinionConSuContextoYElContactoAparte() throws Exception {
        mvc.perform(post("/api/opiniones").contentType(MediaType.APPLICATION_JSON).content(
                "{\"logro\":\"  Me salió un horario  \",\"contacto\":\"ana@correo.co\",\"contexto\":{\"programa\":\"TDSOF_2022\",\"semestre\":\"1\",\"opcion\":3,\"combinaciones\":74918}}"))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.id").isNumber());
        var o = opiniones.findAll().stream().filter(x -> "Me salió un horario".equals(x.getLogro())).findFirst().orElseThrow();
        assertThat(o.getPrograma()).isEqualTo("TDSOF_2022"); assertThat(o.getCombinaciones()).isEqualTo(74918); assertThat(o.getCreado()).isNotNull();
    }

    @Test void rechazaUnaOpinionSinNingunaRespuesta() throws Exception {
        mvc.perform(post("/api/opiniones").contentType(MediaType.APPLICATION_JSON).content("{\"logro\":\"   \"}")).andExpect(status().isBadRequest());
    }

    @Test void rechazaTextosDemasiadoLargos() throws Exception {
        mvc.perform(post("/api/opiniones").contentType(MediaType.APPLICATION_JSON).content("{\"logro\":\"" + "x".repeat(1001) + "\"}")).andExpect(status().isBadRequest());
    }

    @Test void elPanelExigeClave() throws Exception {
        mvc.perform(get("/api/admin/opiniones")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/admin/opiniones").header("Authorization", "Bearer inventado.firma")).andExpect(status().isUnauthorized());
    }

    @Test void elPanelListaYExportaConElContacto() throws Exception {
        mvc.perform(post("/api/opiniones").contentType(MediaType.APPLICATION_JSON).content("{\"falto\":\"=HYPERLINK(\\\"x\\\")\",\"contacto\":\"3000000000\"}")).andExpect(status().isCreated());
        mvc.perform(get("/api/admin/opiniones").header("Authorization", token())).andExpect(status().isOk()).andExpect(jsonPath("$.content[0].id").isNumber());
        var csv = mvc.perform(get("/api/admin/opiniones.csv").header("Authorization", token())).andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        assertThat(csv).contains("\"'=HYPERLINK(\"\"x\"\")\"").contains("3000000000"); // sin inyección de fórmulas
    }

    @Test void respondeSalud() throws Exception { mvc.perform(get("/api/salud")).andExpect(status().isOk()); }
}
