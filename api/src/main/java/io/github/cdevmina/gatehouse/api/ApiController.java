package io.github.cdevmina.gatehouse.api;

import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import io.github.cdevmina.gatehouse.config.JwtAuthorityMapper;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class ApiController {

    /** Public: says what this service is, so a visitor to the bare URL isn't met by a 403. */
    @GetMapping("/")
    public Map<String, Object> index() {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("service", "Gatehouse API");
        body.put("endpoints", List.of("GET /api/me (any Gatehouse token)",
            "GET /api/admin/report (reports:read scope and admin role)"));
        body.put("source", "https://github.com/CDevmina/gatehouse");
        return body;
    }

    /** Any valid Gatehouse token. Returns what the API read from it. */
    @GetMapping("/api/me")
    public Map<String, Object> me(JwtAuthenticationToken auth) {
        Jwt token = auth.getToken();
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("message", "Token accepted. This is what the API read from it.");
        body.put("subject", token.getSubject());
        body.put("email", token.getClaimAsString("email"));
        body.put("roles", JwtAuthorityMapper.roles(token));
        body.put("authorities", names(auth));
        body.put("tokenExpiresAt", String.valueOf(token.getExpiresAt()));
        return body;
    }

    /** Needs the reports:read scope and the admin role; the rule is in SecurityConfig. */
    @GetMapping("/api/admin/report")
    public Map<String, Object> adminReport(JwtAuthenticationToken auth) {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("message", "Admin report. Only tokens with reports:read and the admin role get here.");
        body.put("generatedAt", Instant.now().toString());
        body.put("requestedBy", auth.getToken().getClaimAsString("email"));
        body.put("rows", List.of(
            Map.of("metric", "Sign-ins today", "value", 42, "note", "sample data"),
            Map.of("metric", "Tokens refused today", "value", 7, "note", "sample data")));
        return body;
    }

    private static List<String> names(JwtAuthenticationToken auth) {
        return auth.getAuthorities().stream().map(GrantedAuthority::getAuthority).sorted().toList();
    }
}
