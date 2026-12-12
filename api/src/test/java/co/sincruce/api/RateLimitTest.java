package co.sincruce.api;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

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

@Testcontainers
@SpringBootTest(properties = "sincruce.rate-limit-por-hora=2")
@AutoConfigureMockMvc
class RateLimitTest {
    @Container @ServiceConnection static PostgreSQLContainer pg = new PostgreSQLContainer("postgres:17");
    @Autowired MockMvc mvc;

    @Test void elTercerEnvioDeLaMismaIpEnUnaHoraSeRechaza() throws Exception {
        var body = "{\"logro\":\"hola\"}";
        for (int i = 0; i < 2; i++) mvc.perform(post("/api/opiniones").contentType(MediaType.APPLICATION_JSON).content(body)).andExpect(status().isCreated());
        mvc.perform(post("/api/opiniones").contentType(MediaType.APPLICATION_JSON).content(body)).andExpect(status().isTooManyRequests());
    }
}
