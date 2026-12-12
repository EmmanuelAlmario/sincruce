package co.sincruce.api;

import java.nio.ByteBuffer;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;

/** Códigos de un solo uso de 6 dígitos (RFC 6238, SHA-1, 30 s): los que muestra Google Authenticator, Authy, etc. */
final class Totp {
    private Totp() {}

    static String codigo(byte[] secreto, long paso) {
        try {
            var mac = Mac.getInstance("HmacSHA1"); mac.init(new SecretKeySpec(secreto, "HmacSHA1"));
            byte[] h = mac.doFinal(ByteBuffer.allocate(8).putLong(paso).array());
            int o = h[h.length - 1] & 0xf;
            int n = ((h[o] & 0x7f) << 24) | ((h[o + 1] & 0xff) << 16) | ((h[o + 2] & 0xff) << 8) | (h[o + 3] & 0xff);
            return String.format("%06d", n % 1_000_000);
        } catch (java.security.GeneralSecurityException e) { throw new IllegalStateException(e); }
    }

    /** Devuelve el paso de 30 s que coincide (se admite ±1 por desfase del reloj) o -1. Un paso ya usado no vale: evita repetir un código espiado. */
    static long verificar(byte[] secreto, String codigo, long ahoraSeg, long ultimoPaso) {
        if (codigo == null || !codigo.matches("\\d{6}")) return -1;
        long hoy = ahoraSeg / 30, hallado = -1;
        for (long p = hoy - 1; p <= hoy + 1; p++) if (p > ultimoPaso && java.security.MessageDigest.isEqual(codigo(secreto, p).getBytes(), codigo.getBytes())) hallado = p;
        return hallado;
    }

    static byte[] base32(String s) {
        var limpio = s.replaceAll("[\\s=-]", "").toUpperCase();
        var out = new java.io.ByteArrayOutputStream(); int buf = 0, bits = 0;
        for (char c : limpio.toCharArray()) {
            int v = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567".indexOf(c);
            if (v < 0) throw new IllegalArgumentException("Base32 inválido");
            buf = (buf << 5) | v; bits += 5;
            if (bits >= 8) { out.write((buf >> (bits - 8)) & 0xff); bits -= 8; }
        }
        return out.toByteArray();
    }
}
