package io.github.cdevmina.authflowlab;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Instant;
import java.util.List;
import java.util.Map;

import org.junit.jupiter.api.Test;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.oauth2.jwt.Jwt;

import io.github.cdevmina.authflowlab.config.JwtAuthorityMapper;

class JwtAuthorityMapperTest {

    private static Jwt token(Map<String, Object> claims) {
        return Jwt.withTokenValue("t").header("alg", "RS256").claims(c -> c.putAll(claims))
            .issuedAt(Instant.now()).expiresAt(Instant.now().plusSeconds(60)).build();
    }

    private static List<String> names(JwtAuthorityMapper mapper, Jwt jwt) {
        return mapper.convert(jwt).stream().map(GrantedAuthority::getAuthority).toList();
    }

    @Test
    void scopesBecomeScopeAuthorities() {
        var jwt = token(Map.of("scope", "openid authflow:admin"));
        assertThat(names(new JwtAuthorityMapper(""), jwt))
            .containsExactlyInAnyOrder("SCOPE_openid", "SCOPE_authflow:admin");
    }

    @Test
    void nestedKeycloakRolesBecomeRoleAuthorities() {
        var jwt = token(Map.of("scope", "openid", "realm_access", Map.of("roles", List.of("admin", "user"))));
        assertThat(names(new JwtAuthorityMapper("realm_access.roles"), jwt))
            .contains("SCOPE_openid", "ROLE_admin", "ROLE_user");
    }

    @Test
    void missingRolesClaimIsIgnored() {
        var jwt = token(Map.of("scope", "openid"));
        assertThat(names(new JwtAuthorityMapper("realm_access.roles"), jwt)).containsExactly("SCOPE_openid");
    }
}
