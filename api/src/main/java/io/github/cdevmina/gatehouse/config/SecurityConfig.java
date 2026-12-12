package io.github.cdevmina.gatehouse.config;

import java.io.IOException;
import java.util.LinkedHashMap;
import java.util.Map;

import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.MediaType;
import org.springframework.security.authorization.AuthorityAuthorizationManager;
import org.springframework.security.authorization.AuthorizationManagers;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.oauth2.jose.jws.SignatureAlgorithm;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter;
import org.springframework.security.oauth2.server.resource.web.BearerTokenAuthenticationEntryPoint;
import org.springframework.security.oauth2.server.resource.web.access.BearerTokenAccessDeniedHandler;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.access.AccessDeniedHandler;
import org.springframework.security.web.AuthenticationEntryPoint;

@Configuration
public class SecurityConfig {

    public static final String REPORTS_SCOPE = "SCOPE_reports:read";
    public static final String ADMIN_ROLE = "ROLE_admin";

    /**
     * A stateless resource server. No sessions, no login page, no cookies: every call to /api/**
     * needs a bearer token that Gatehouse signed for this API.
     */
    @Bean
    SecurityFilterChain api(HttpSecurity http, ObjectMapper json) throws Exception {
        JwtAuthenticationConverter converter = new JwtAuthenticationConverter();
        converter.setJwtGrantedAuthoritiesConverter(new JwtAuthorityMapper());

        http.authorizeHttpRequests(auth -> auth
                .requestMatchers("/", "/error", "/actuator/health/**").permitAll()
                // Both rules must hold: the token was granted the reports scope AND its owner is an admin.
                .requestMatchers("/api/admin/**").access(AuthorizationManagers.allOf(
                    AuthorityAuthorizationManager.hasAuthority(REPORTS_SCOPE),
                    AuthorityAuthorizationManager.hasAuthority(ADMIN_ROLE)))
                .requestMatchers("/api/**").authenticated()
                .anyRequest().denyAll())
            .oauth2ResourceServer(rs -> rs
                .jwt(jwt -> jwt.jwtAuthenticationConverter(converter))
                .authenticationEntryPoint(unauthorized(json))
                .accessDeniedHandler(forbidden(json)))
            .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            // Bearer tokens are never sent by the browser on its own, so CSRF doesn't apply.
            .csrf(csrf -> csrf.disable());
        return http.build();
    }

    /**
     * Verifies RS256 signatures with the keys Gatehouse publishes, then runs {@link TokenValidators}.
     * The key set is fetched on the first call and cached, so the API starts even if Gatehouse is down.
     */
    @Bean
    JwtDecoder jwtDecoder(GatehouseProperties props) {
        NimbusJwtDecoder decoder = NimbusJwtDecoder.withJwkSetUri(props.jwksUri())
            .jwsAlgorithm(SignatureAlgorithm.RS256)
            // The typ header is checked in TokenValidators instead, which expects at+jwt (RFC 9068).
            .validateType(false)
            .build();
        decoder.setJwtValidator(TokenValidators.forGatehouse(props));
        return decoder;
    }

    /** 401 with the standard WWW-Authenticate header, plus a JSON body that says why. */
    private static AuthenticationEntryPoint unauthorized(ObjectMapper json) {
        BearerTokenAuthenticationEntryPoint standard = new BearerTokenAuthenticationEntryPoint();
        return (request, response, ex) -> {
            standard.commence(request, response, ex);
            write(json, response, "unauthorized", ex.getMessage());
        };
    }

    /** 403 with the standard WWW-Authenticate header, plus a JSON body naming what was missing. */
    private static AccessDeniedHandler forbidden(ObjectMapper json) {
        BearerTokenAccessDeniedHandler standard = new BearerTokenAccessDeniedHandler();
        return (request, response, ex) -> {
            standard.handle(request, response, ex);
            write(json, response, "forbidden",
                "This endpoint needs the reports:read scope and the admin role. Your token doesn't have both.");
        };
    }

    private static void write(ObjectMapper json, HttpServletResponse response, String error, String reason)
        throws IOException {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("status", response.getStatus());
        body.put("error", error);
        body.put("reason", reason);
        response.setContentType(MediaType.APPLICATION_JSON_VALUE);
        json.writeValue(response.getOutputStream(), body);
    }
}
