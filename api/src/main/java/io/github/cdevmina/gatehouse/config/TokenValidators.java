package io.github.cdevmina.gatehouse.config;

import java.time.Duration;
import java.time.Instant;

import org.springframework.security.oauth2.core.DelegatingOAuth2TokenValidator;
import org.springframework.security.oauth2.core.OAuth2Error;
import org.springframework.security.oauth2.core.OAuth2ErrorCodes;
import org.springframework.security.oauth2.core.OAuth2TokenValidator;
import org.springframework.security.oauth2.core.OAuth2TokenValidatorResult;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtClaimNames;
import org.springframework.security.oauth2.jwt.JwtClaimValidator;
import org.springframework.security.oauth2.jwt.JwtTypeValidator;
import org.springframework.security.oauth2.jwt.JwtIssuerValidator;
import org.springframework.security.oauth2.jwt.JwtTimestampValidator;

/**
 * The checks every access token goes through after its signature is verified:
 * <ol>
 *   <li>typed as an access token (typ at+jwt, RFC 9068), so an ID token can't stand in for one</li>
 *   <li>not expired and not used before nbf (Spring's defaults, with a minute of clock skew)</li>
 *   <li>issued by Gatehouse</li>
 *   <li>meant for this API</li>
 *   <li>short-lived: a token that claims to last longer than Gatehouse ever issues is refused</li>
 *   <li>has a subject</li>
 * </ol>
 */
public final class TokenValidators {

    private TokenValidators() {
    }

    public static OAuth2TokenValidator<Jwt> forGatehouse(GatehouseProperties props) {
        return new DelegatingOAuth2TokenValidator<>(
            new JwtTypeValidator("at+jwt"),
            // Spelled out rather than JwtValidators.createDefaultWithIssuer: since Spring
            // Security 7 that default also demands typ JWT, which would refuse at+jwt.
            new JwtTimestampValidator(),
            new JwtIssuerValidator(props.issuer()),
            new JwtClaimValidator<java.util.List<String>>(JwtClaimNames.AUD,
                aud -> aud != null && aud.contains(props.audience())),
            new JwtClaimValidator<String>(JwtClaimNames.SUB, sub -> sub != null && !sub.isBlank()),
            maxLifetime(props.maxTokenLifetime()));
    }

    static OAuth2TokenValidator<Jwt> maxLifetime(Duration max) {
        return jwt -> {
            Instant iat = jwt.getIssuedAt();
            Instant exp = jwt.getExpiresAt();
            if (iat == null || exp == null || Duration.between(iat, exp).compareTo(max) > 0) {
                return OAuth2TokenValidatorResult.failure(new OAuth2Error(OAuth2ErrorCodes.INVALID_TOKEN,
                    "The token must have iat and exp, at most " + max.toMinutes() + " minutes apart", null));
            }
            return OAuth2TokenValidatorResult.success();
        };
    }
}
