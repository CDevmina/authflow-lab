package io.github.cdevmina.gatehouse;

import static org.hamcrest.Matchers.containsString;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.List;

import io.github.cdevmina.gatehouse.config.JwtAuthorityMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.JwtRequestPostProcessor;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class SecurityRulesTest {

    @Autowired
    MockMvc mvc;

    /** A token as Gatehouse would mint it, run through the real authority mapper. */
    private static JwtRequestPostProcessor token(String scope, List<String> roles) {
        return jwt()
            .jwt(j -> j.subject("google-123").claim("email", "ada@example.com").claim("scope", scope)
                .claim("roles", roles))
            .authorities(new JwtAuthorityMapper());
    }

    @Test
    void indexAndHealthArePublic() throws Exception {
        mvc.perform(get("/")).andExpect(status().isOk()).andExpect(jsonPath("$.service").value("Gatehouse API"));
        mvc.perform(get("/actuator/health/readiness")).andExpect(status().isOk());
    }

    @Test
    void noTokenGets401WithAReason() throws Exception {
        mvc.perform(get("/api/me"))
            .andExpect(status().isUnauthorized())
            .andExpect(header().string("WWW-Authenticate", containsString("Bearer")))
            .andExpect(jsonPath("$.error").value("unauthorized"));
    }

    @Test
    void memberReadsTheirOwnData() throws Exception {
        mvc.perform(get("/api/me").with(token("profile:read", List.of("member"))))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.email").value("ada@example.com"))
            .andExpect(jsonPath("$.roles[0]").value("member"));
    }

    @Test
    void memberIsRefusedTheAdminReport() throws Exception {
        mvc.perform(get("/api/admin/report").with(token("profile:read", List.of("member"))))
            .andExpect(status().isForbidden())
            .andExpect(header().string("WWW-Authenticate", containsString("insufficient_scope")))
            .andExpect(jsonPath("$.error").value("forbidden"));
    }

    @Test
    void adminWithScopeAndRoleGetsTheReport() throws Exception {
        mvc.perform(get("/api/admin/report").with(token("profile:read reports:read", List.of("admin"))))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.requestedBy").value("ada@example.com"));
    }

    @Test
    void scopeWithoutAdminRoleIsNotEnough() throws Exception {
        mvc.perform(get("/api/admin/report").with(token("profile:read reports:read", List.of("member"))))
            .andExpect(status().isForbidden());
    }

    @Test
    void adminRoleWithoutScopeIsNotEnough() throws Exception {
        mvc.perform(get("/api/admin/report").with(token("profile:read", List.of("admin"))))
            .andExpect(status().isForbidden());
    }

    @Test
    void unknownPathsAreDenied() throws Exception {
        mvc.perform(get("/something-else").with(token("profile:read", List.of("admin"))))
            .andExpect(status().isForbidden());
    }
}
