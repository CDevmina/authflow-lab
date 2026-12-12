package io.github.cdevmina.gatehouse.config;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.security.KeyPair;
import java.security.KeyPairGenerator;
import java.security.interfaces.RSAPrivateKey;
import java.security.interfaces.RSAPublicKey;
import java.time.Duration;
import java.time.Instant;
import java.util.Date;
import java.util.List;
import java.util.function.Consumer;

import com.nimbusds.jose.JOSEObjectType;
import com.nimbusds.jose.JWSAlgorithm;
import com.nimbusds.jose.JWSHeader;
import com.nimbusds.jose.crypto.RSASSASigner;
import com.nimbusds.jwt.JWTClaimsSet;
import com.nimbusds.jwt.SignedJWT;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtException;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;

/** Signs real RS256 tokens and runs them through the same validators the API uses. */
class TokenValidatorsTest {

    static final GatehouseProperties PROPS = new GatehouseProperties("https://gatehouse.test",
        "https://gatehouse.test/.well-known/jwks.json", "gatehouse-api", Duration.ofMinutes(10));

    static KeyPair keys;
    static KeyPair otherKeys;

    @BeforeAll
    static void makeKeys() throws Exception {
        KeyPairGenerator gen = KeyPairGenerator.getInstance("RSA");
        gen.initialize(2048);
        keys = gen.generateKeyPair();
        otherKeys = gen.generateKeyPair();
    }

    static NimbusJwtDecoder decoder() {
        NimbusJwtDecoder decoder = NimbusJwtDecoder.withPublicKey((RSAPublicKey) keys.getPublic()).validateType(false).build();
        decoder.setJwtValidator(TokenValidators.forGatehouse(PROPS));
        return decoder;
    }

    static String sign(KeyPair with, Consumer<JWTClaimsSet.Builder> change) throws Exception {
        return sign(with, "at+jwt", change);
    }

    static String sign(KeyPair with, String typ, Consumer<JWTClaimsSet.Builder> change) throws Exception {
        Instant now = Instant.now();
        JWTClaimsSet.Builder claims = new JWTClaimsSet.Builder()
            .issuer("https://gatehouse.test")
            .audience("gatehouse-api")
            .subject("google-123")
            .issueTime(Date.from(now))
            .expirationTime(Date.from(now.plus(Duration.ofMinutes(5))))
            .claim("scope", "profile:read")
            .claim("roles", List.of("member"));
        change.accept(claims);
        SignedJWT jwt = new SignedJWT(
            new JWSHeader.Builder(JWSAlgorithm.RS256).keyID("k1").type(new JOSEObjectType(typ)).build(), claims.build());
        jwt.sign(new RSASSASigner((RSAPrivateKey) with.getPrivate()));
        return jwt.serialize();
    }

    @Test
    void acceptsATokenGatehouseWouldIssue() throws Exception {
        Jwt jwt = decoder().decode(sign(keys, c -> { }));
        assertThat(jwt.getSubject()).isEqualTo("google-123");
    }

    @Test
    void refusesASignatureFromAnotherKey() {
        assertThatThrownBy(() -> decoder().decode(sign(otherKeys, c -> { }))).isInstanceOf(JwtException.class);
    }

    @Test
    void refusesAnotherIssuer() {
        assertThatThrownBy(() -> decoder().decode(sign(keys, c -> c.issuer("https://evil.test"))))
            .isInstanceOf(JwtException.class);
    }

    @Test
    void refusesATokenMeantForAnotherService() {
        assertThatThrownBy(() -> decoder().decode(sign(keys, c -> c.audience("billing-api"))))
            .isInstanceOf(JwtException.class);
    }

    @Test
    void refusesAnExpiredToken() {
        Instant past = Instant.now().minus(Duration.ofHours(1));
        assertThatThrownBy(() -> decoder().decode(sign(keys, c -> c.issueTime(Date.from(past))
            .expirationTime(Date.from(past.plus(Duration.ofMinutes(5)))))))
            .isInstanceOf(JwtException.class);
    }

    @Test
    void refusesALongLivedToken() {
        assertThatThrownBy(() -> decoder().decode(sign(keys,
            c -> c.expirationTime(Date.from(Instant.now().plus(Duration.ofDays(30)))))))
            .isInstanceOf(JwtException.class)
            .hasMessageContaining("at most 10 minutes");
    }

    @Test
    void refusesATokenNotTypedAsAnAccessToken() {
        assertThatThrownBy(() -> decoder().decode(sign(keys, "JWT", c -> { }))).isInstanceOf(JwtException.class);
    }

    @Test
    void refusesATokenWithoutASubject() {
        assertThatThrownBy(() -> decoder().decode(sign(keys, c -> c.subject(null))))
            .isInstanceOf(JwtException.class);
    }
}
