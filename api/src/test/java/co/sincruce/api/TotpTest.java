package co.sincruce.api;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

class TotpTest {
    static final byte[] RFC = "12345678901234567890".getBytes(); // secreto de prueba del RFC 6238

    @Test void daElCodigoDelRfcEnElInstanteDe59Segundos() { assertThat(Totp.codigo(RFC, 59 / 30)).isEqualTo("287082"); }
    @Test void base32DecodificaElMismoSecreto() { assertThat(Totp.base32("GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ")).isEqualTo(RFC); }
    @Test void aceptaUnPasoDeDesfaseYRechazaElSiguienteMasLejano() {
        assertThat(Totp.verificar(RFC, "287082", 59 + 30, -1)).isEqualTo(1);   // llegó 30 s tarde
        assertThat(Totp.verificar(RFC, "287082", 59 + 90, -1)).isEqualTo(-1);  // llegó 90 s tarde
    }
    @Test void unCodigoYaUsadoNoVuelveAValer() { assertThat(Totp.verificar(RFC, "287082", 59, 1)).isEqualTo(-1); }
    @Test void rechazaLoQueNoSonSeisDigitos() { assertThat(Totp.verificar(RFC, "abc", 59, -1)).isEqualTo(-1); }
}
