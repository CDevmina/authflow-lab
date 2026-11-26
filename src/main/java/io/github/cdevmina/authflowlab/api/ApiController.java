package io.github.cdevmina.authflowlab.api;

import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api")
public class ApiController {

    /** Any valid access token can call this. */
    @GetMapping("/me")
    public Map<String, Object> me(JwtAuthenticationToken auth) {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("subject", auth.getToken().getSubject());
        body.put("issuer", String.valueOf(auth.getToken().getIssuer()));
        body.put("authorities", names(auth));
        body.put("message", "Your access token was accepted.");
        return body;
    }

    /** Needs the admin scope (or admin role). The rule lives in SecurityConfig. */
    @GetMapping("/admin/report")
    public Map<String, Object> adminReport(JwtAuthenticationToken auth) {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("report", "Sample admin report (static demo data)");
        body.put("generatedAt", Instant.now().toString());
        body.put("calledBy", auth.getToken().getSubject());
        body.put("authorities", names(auth));
        return body;
    }

    private static List<String> names(JwtAuthenticationToken auth) {
        return auth.getAuthorities().stream().map(GrantedAuthority::getAuthority).sorted().toList();
    }
}
