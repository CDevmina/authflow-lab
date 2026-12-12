package io.github.cdevmina.authflowlab.tokens;

import java.nio.charset.StandardCharsets;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Base64;
import java.util.Collection;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;

/**
 * Splits a JWT into header and payload for display. This does NOT check the signature:
 * Spring Security already checked the ID token at login, and the API checks the access token
 * on every call. This class only makes the contents readable.
 */
@Component
public class TokenDecoder {

    private static final DateTimeFormatter WHEN =
        DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss 'UTC'").withZone(ZoneOffset.UTC);
    private static final TypeReference<LinkedHashMap<String, Object>> MAP = new TypeReference<>() { };

    private final ObjectMapper json;
    private final ClaimExplainer explainer;
    private final Clock clock;

    @Autowired
    public TokenDecoder(ObjectMapper json, ClaimExplainer explainer) {
        this(json, explainer, Clock.systemUTC());
    }

    TokenDecoder(ObjectMapper json, ClaimExplainer explainer, Clock clock) {
        this.json = json;
        this.explainer = explainer;
        this.clock = clock;
    }

    public DecodedToken decode(String raw) {
        if (raw == null) {
            return null;
        }
        String[] parts = raw.split("\\.");
        if (parts.length != 3) {
            return DecodedToken.opaque(raw);
        }
        try {
            Map<String, Object> header = parse(parts[0]);
            Map<String, Object> payload = parse(parts[1]);
            List<ClaimRow> headerRows = new ArrayList<>();
            header.forEach((k, v) -> headerRows.add(new ClaimRow(k, show(v), null, explainer.header(k))));
            List<ClaimRow> claimRows = new ArrayList<>();
            payload.forEach((k, v) -> claimRows.add(
                new ClaimRow(k, show(v), explainer.isTime(k) ? when(v) : null, explainer.claim(k))));
            return new DecodedToken(raw, true, headerRows, claimRows, payload);
        } catch (IllegalArgumentException | java.io.IOException e) {
            return DecodedToken.opaque(raw);
        }
    }

    private Map<String, Object> parse(String part) throws java.io.IOException {
        byte[] bytes = Base64.getUrlDecoder().decode(part);
        return json.readValue(new String(bytes, StandardCharsets.UTF_8), MAP);
    }

    private String show(Object value) {
        if (value instanceof Collection<?> list) {
            return list.stream().map(String::valueOf).collect(Collectors.joining(", "));
        }
        if (value instanceof Map<?, ?>) {
            try {
                return json.writeValueAsString(value);
            } catch (java.io.IOException e) {
                return String.valueOf(value);
            }
        }
        return String.valueOf(value);
    }

    String when(Object value) {
        if (!(value instanceof Number seconds)) {
            return null;
        }
        Instant at = Instant.ofEpochSecond(seconds.longValue());
        Duration diff = Duration.between(Instant.now(clock), at);
        return WHEN.format(at) + " (" + relative(diff) + ")";
    }

    private static String relative(Duration diff) {
        long s = Math.abs(diff.getSeconds());
        String amount = s >= 3600 ? (s / 3600) + " h " + (s % 3600 / 60) + " min"
            : s >= 60 ? (s / 60) + " min " + (s % 60) + " s"
            : s + " s";
        return diff.isNegative() ? amount + " ago" : "in " + amount;
    }
}
