package com.angelys.sistema.security;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.Base64;
import java.util.Set;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;

@Component
public class ValidadorRol {
    private final String secret;
    private final long ttlSeconds;
    private final ObjectMapper objectMapper;

    public ValidadorRol(
            @Value("${angelys.security.jwt-secret}") String secret,
            @Value("${angelys.security.jwt-ttl-minutes:480}") long ttlMinutes,
            ObjectMapper objectMapper) {
        if (secret.getBytes(StandardCharsets.UTF_8).length < 32) {
            throw new IllegalArgumentException("JWT_SECRET debe tener al menos 32 bytes");
        }
        this.secret = secret;
        this.ttlSeconds = Math.multiplyExact(ttlMinutes, 60);
        this.objectMapper = objectMapper;
    }

    public String emitirToken(int idUsuario, String rol) {
        try {
            long expira = System.currentTimeMillis() / 1000 + ttlSeconds;
            String header = codificar("{\"alg\":\"HS256\",\"typ\":\"JWT\"}");
            String payload = codificar(objectMapper.writeValueAsString(
                    new TokenClaims(idUsuario, rol, expira)));
            String contenido = header + "." + payload;
            return contenido + "." + Base64.getUrlEncoder().withoutPadding().encodeToString(firmar(contenido));
        } catch (Exception exception) {
            throw new IllegalStateException("No se pudo emitir el token de sesión", exception);
        }
    }

    public TokenClaims validar(String authorization, String... rolesPermitidos) {
        if (authorization == null || !authorization.startsWith("Bearer ")) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Se requiere un token Bearer");
        }
        try {
            String[] partes = authorization.substring(7).split("\\.", -1);
            if (partes.length != 3) {
                throw new IllegalArgumentException("Formato de token inválido");
            }
            String contenido = partes[0] + "." + partes[1];
            byte[] firmaRecibida = Base64.getUrlDecoder().decode(partes[2]);
            if (!MessageDigest.isEqual(firmar(contenido), firmaRecibida)) {
                throw new IllegalArgumentException("Firma de token inválida");
            }
            JsonNode payload = objectMapper.readTree(Base64.getUrlDecoder().decode(partes[1]));
            TokenClaims claims = new TokenClaims(payload.path("idUsuario").asInt(0),
                    payload.path("rol").asText(""), payload.path("expira").asLong(0));
            if (claims.idUsuario() <= 0 || claims.expira() <= System.currentTimeMillis() / 1000) {
                throw new IllegalArgumentException("Token vencido o inválido");
            }
            if (!Set.of(rolesPermitidos).contains(claims.rol())) {
                throw new ResponseStatusException(HttpStatus.FORBIDDEN, "El rol no permite esta operación");
            }
            return claims;
        } catch (ResponseStatusException exception) {
            throw exception;
        } catch (Exception exception) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Token inválido", exception);
        }
    }

    private String codificar(String valor) {
        return Base64.getUrlEncoder().withoutPadding()
                .encodeToString(valor.getBytes(StandardCharsets.UTF_8));
    }

    private byte[] firmar(String contenido) throws Exception {
        Mac mac = Mac.getInstance("HmacSHA256");
        mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
        return mac.doFinal(contenido.getBytes(StandardCharsets.US_ASCII));
    }

    public record TokenClaims(int idUsuario, String rol, long expira) {
    }
}
