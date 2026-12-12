package io.github.cdevmina.gatehouse.config;

import java.time.Duration;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.util.Assert;

/**
 * Where tokens come from and who they're for.
 *
 * @param issuer        the "iss" every token must carry: the Gatehouse web app's own URL
 * @param jwksUri       where Gatehouse publishes the public keys that verify its signatures
 * @param audience      the "aud" every token must carry, so a token minted for another service is refused
 * @param maxTokenLifetime longest exp minus iat accepted; Gatehouse issues 5-minute tokens
 */
@ConfigurationProperties("gatehouse")
public record GatehouseProperties(String issuer, String jwksUri, String audience, Duration maxTokenLifetime) {

    public GatehouseProperties {
        Assert.hasText(issuer, "gatehouse.issuer must be set");
        Assert.hasText(jwksUri, "gatehouse.jwks-uri must be set");
        Assert.hasText(audience, "gatehouse.audience must be set");
        Assert.notNull(maxTokenLifetime, "gatehouse.max-token-lifetime must be set");
    }
}
