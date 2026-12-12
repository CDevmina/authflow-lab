package io.github.cdevmina.authflowlab.tokens;

import java.util.List;
import java.util.Map;

/**
 * A token split into its parts for display. Opaque tokens have no header or claims.
 */
public record DecodedToken(String raw, boolean jwt, List<ClaimRow> header, List<ClaimRow> claims,
                           Map<String, Object> payload) {

    public static DecodedToken opaque(String raw) {
        return new DecodedToken(raw, false, List.of(), List.of(), Map.of());
    }

    public boolean hasClaim(String name) {
        return claims.stream().anyMatch(c -> c.name().equals(name));
    }

    /** Raw token with the signature part hidden, so screenshots don't leak a usable token. */
    public String rawWithoutSignature() {
        if (!jwt) {
            return raw.length() > 12 ? raw.substring(0, 6) + "…" + raw.substring(raw.length() - 4) : "…";
        }
        return raw.substring(0, raw.lastIndexOf('.') + 1) + "[signature hidden]";
    }
}
