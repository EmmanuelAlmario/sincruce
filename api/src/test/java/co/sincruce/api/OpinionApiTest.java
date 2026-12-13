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

    @Test void guardaSoloRespuestasCerradasYLosFiltros() throws Exception {
        mvc.perform(post("/api/opiniones").contentType(MediaType.APPLICATION_JSON).content(
                "{\"trabaja\":\"noche\",\"logroOk\":\"si\",\"facil\":4,\"fuente\":\"estado\",\"contexto\":{\"programa\":\"TDSOF_2022\",\"semestre\":\"1\","
                + "\"prefs\":{\"prio\":\"hu\",\"diasNo\":\"0,4\",\"desde\":600,\"hasta\":0,\"maxDias\":3,\"maxHueco\":90,\"sedeNo\":\"\"}}}"))
                .andExpect(status().isCreated());
        var o = opiniones.findAll().stream().filter(x -> "noche".equals(x.getTrabaja())).findFirst().orElseThrow();
        assertThat(o.getFacil()).isEqualTo(4); assertThat(o.getDiasNo()).isEqualTo("0,4"); assertThat(o.getDesde()).isEqualTo(600); assertThat(o.getMaxDias()).isEqualTo(3);
        var csv = mvc.perform(get("/api/admin/opiniones.csv").header("Authorization", token())).andReturn().getResponse().getContentAsString();
        assertThat(csv.lines().findFirst().orElseThrow()).contains("trabaja", "logro_ok", "dias_no", "max_hueco");
    }

    @Test void rechazaRespuestasCerradasFueraDeLaLista() throws Exception {
        mvc.perform(post("/api/opiniones").contentType(MediaType.APPLICATION_JSON).content("{\"trabaja\":\"x\"}")).andExpect(status().isBadRequest());
        mvc.perform(post("/api/opiniones").contentType(MediaType.APPLICATION_JSON).content("{\"facil\":6}")).andExpect(status().isBadRequest());
        mvc.perform(post("/api/opiniones").contentType(MediaType.APPLICATION_JSON).content("{\"logroOk\":\"si\",\"contexto\":{\"prefs\":{\"diasNo\":\"9\"}}}")).andExpect(status().isBadRequest());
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

    @Test void elLatidoSeVeEnLaPresenciaDelPanel() throws Exception {
        mvc.perform(post("/api/latido").contentType(MediaType.APPLICATION_JSON).content("{\"programa\":\"TDSOF_2022\",\"semestre\":\"1\"}").header("User-Agent", "prueba-latido")).andExpect(status().isNoContent());
        mvc.perform(post("/api/latido").contentType(MediaType.APPLICATION_JSON).content("{\"programa\":\"" + "x".repeat(41) + "\"}")).andExpect(status().isBadRequest());
        mvc.perform(get("/api/admin/presencia")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/admin/presencia").header("Authorization", token())).andExpect(status().isOk())
                .andExpect(jsonPath("$.ahora").value(org.hamcrest.Matchers.greaterThanOrEqualTo(1)))
                .andExpect(jsonPath("$.detalle[?(@.programa == 'TDSOF_2022')].personas").exists());
    }

    @Test void elPanelSoloAceptaElOrigenLocal() throws Exception {
        mvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.options("/api/admin/opiniones").header("Origin", "http://localhost:4801").header("Access-Control-Request-Method", "GET"))
                .andExpect(header().string("Access-Control-Allow-Origin", "http://localhost:4801"));
        mvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.options("/api/admin/opiniones").header("Origin", "http://localhost:4800").header("Access-Control-Request-Method", "GET"))
                .andExpect(status().isForbidden()); // el sitio publicado ya no puede usar el panel
    }

    @Test void laPresenciaOlvidaAQuienDejaDeLatirYTieneTecho() {
        var p = new PresenciaService();
        p.latir("a", "TDSOF_2022", "1", 0); p.latir("b", "TDSOF_2022", "1", 0); p.latir("c", null, null, 100_000);
        var r = p.resumen(120_000);
        assertThat(r.ahora()).isEqualTo(3); assertThat(r.detalle().getFirst().personas()).isEqualTo(2);
        assertThat(p.resumen(PresenciaService.VENTANA_MS + 1).ahora()).isEqualTo(1); // a y b ya no laten
        for (int i = 0; i < PresenciaService.TOPE + 50; i++) p.latir("v" + i, null, null, 200_000);
        assertThat(p.resumen(200_000).ahora()).isEqualTo(PresenciaService.TOPE);
    }

    @Test void respondeSalud() throws Exception { mvc.perform(get("/api/salud")).andExpect(status().isOk()); }
}
