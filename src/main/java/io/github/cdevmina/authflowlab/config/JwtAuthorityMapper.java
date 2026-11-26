package io.github.cdevmina.authflowlab.config;

import java.util.ArrayList;
import java.util.Collection;
import java.util.List;
import java.util.Map;

import org.springframework.core.convert.converter.Converter;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.server.resource.authentication.JwtGrantedAuthoritiesConverter;
import org.springframework.util.StringUtils;

/**
 * Turns an access token into Spring authorities.
 * <ul>
 *   <li>Every value in "scope" or "scp" becomes SCOPE_value (Spring's default).</li>
 *   <li>If a roles claim is configured, every role in it becomes ROLE_value.</li>
 * </ul>
 * Asgardeo puts the admin permission in the scope claim. Keycloak puts realm roles under
 * realm_access.roles, so it uses the second rule.
 */
public class JwtAuthorityMapper implements Converter<Jwt, Collection<GrantedAuthority>> {

    private final JwtGrantedAuthoritiesConverter scopes = new JwtGrantedAuthoritiesConverter();
    private final String rolesClaim;

    public JwtAuthorityMapper(String rolesClaim) {
        this.rolesClaim = rolesClaim;
    }

    @Override
    public Collection<GrantedAuthority> convert(Jwt jwt) {
        List<GrantedAuthority> authorities = new ArrayList<>(scopes.convert(jwt));
        if (StringUtils.hasText(rolesClaim)) {
            for (String role : readRoles(jwt.getClaims(), rolesClaim)) {
                authorities.add(new SimpleGrantedAuthority("ROLE_" + role));
            }
        }
        return authorities;
    }

    @SuppressWarnings("unchecked")
    public static List<String> readRoles(Map<String, Object> claims, String path) {
        Object current = claims;
        for (String part : path.split("\\.")) {
            if (!(current instanceof Map<?, ?> map)) {
                return List.of();
            }
            current = map.get(part);
        }
        if (current instanceof Collection<?> values) {
            return values.stream().map(String::valueOf).toList();
        }
        if (current instanceof String value) {
            return List.of(value.split("[ ,]+"));
        }
        return List.of();
    }
}
