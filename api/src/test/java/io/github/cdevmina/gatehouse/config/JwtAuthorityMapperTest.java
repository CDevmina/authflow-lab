package io.github.cdevmina.gatehouse.config;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Instant;
import java.util.List;

import org.junit.jupiter.api.Test;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.oauth2.jwt.Jwt;

class JwtAuthorityMapperTest {

    private static List<String> authorities(Jwt jwt) {
        return new JwtAuthorityMapper().convert(jwt).stream().map(GrantedAuthority::getAuthority).sorted().toList();
    }

    private static Jwt.Builder base() {
        return Jwt.withTokenValue("t").header("alg", "RS256").subject("s").issuedAt(Instant.now())
            .expiresAt(Instant.now().plusSeconds(300));
    }

    @Test
    void scopesAndRolesBecomeAuthorities() {
        Jwt jwt = base().claim("scope", "profile:read reports:read").claim("roles", List.of("admin")).build();
        assertThat(authorities(jwt)).containsExactly("ROLE_admin", "SCOPE_profile:read", "SCOPE_reports:read");
    }

    @Test
    void aTokenWithoutRolesOnlyHasScopes() {
        Jwt jwt = base().claim("scope", "profile:read").build();
        assertThat(authorities(jwt)).containsExactly("SCOPE_profile:read");
    }
}
