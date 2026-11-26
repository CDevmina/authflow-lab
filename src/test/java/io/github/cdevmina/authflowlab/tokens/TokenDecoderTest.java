package io.github.cdevmina.authflowlab.tokens;

import static org.assertj.core.api.Assertions.assertThat;

import java.nio.charset.StandardCharsets;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.Base64;

import org.junit.jupiter.api.Test;

import com.fasterxml.jackson.databind.ObjectMapper;

public class TokenDecoderTest {

    private final Clock clock = Clock.fixed(Instant.ofEpochSecond(1_700_000_000), ZoneOffset.UTC);
    private final TokenDecoder decoder = new TokenDecoder(new ObjectMapper(), new ClaimExplainer(), clock);

    public static String jwt(String headerJson, String payloadJson) {
        var b64 = Base64.getUrlEncoder().withoutPadding();
        return b64.encodeToString(headerJson.getBytes(StandardCharsets.UTF_8)) + "."
            + b64.encodeToString(payloadJson.getBytes(StandardCharsets.UTF_8)) + ".c2lnbmF0dXJl";
    }

    @Test
    void decodesClaimsInOrderWithExplanations() {
        var token = decoder.decode(jwt("{\"alg\":\"RS256\",\"kid\":\"k1\"}",
            "{\"iss\":\"https://idp.example\",\"sub\":\"u-1\",\"aud\":[\"app\",\"api\"],\"exp\":1700000300}"));

        assertThat(token.jwt()).isTrue();
        assertThat(token.claims()).extracting(ClaimRow::name).containsExactly("iss", "sub", "aud", "exp");
        assertThat(token.claims().get(0).explanation()).startsWith("Issuer.");
        assertThat(token.claims().get(2).value()).isEqualTo("app, api");
        assertThat(token.header().get(0).explanation()).contains("RS256");
    }

    @Test
    void timeClaimsGetReadableDates() {
        var token = decoder.decode(jwt("{\"alg\":\"RS256\"}", "{\"exp\":1700000300,\"iat\":1699999940}"));

        assertThat(token.claims().get(0).when()).isEqualTo("2023-11-14 22:18:20 UTC (in 5 min 0 s)");
        assertThat(token.claims().get(1).when()).endsWith("(1 min 0 s ago)");
    }

    @Test
    void unknownClaimsSayTheyAreCustom() {
        var token = decoder.decode(jwt("{\"alg\":\"RS256\"}", "{\"favourite_colour\":\"green\"}"));
        assertThat(token.claims().get(0).explanation()).contains("custom claim");
    }

    @Test
    void opaqueTokensAreNotDecoded() {
        var token = decoder.decode("8f2c1d6e-opaque-reference");
        assertThat(token.jwt()).isFalse();
        assertThat(token.claims()).isEmpty();
        assertThat(token.rawWithoutSignature()).doesNotContain("opaque-reference");
    }

    @Test
    void signatureIsHiddenFromTheEncodedView() {
        var raw = jwt("{\"alg\":\"RS256\"}", "{\"sub\":\"x\"}");
        assertThat(decoder.decode(raw).rawWithoutSignature()).endsWith(".[signature hidden]").doesNotContain("c2lnbmF0dXJl");
    }
}
