package io.github.cdevmina.authflowlab.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * Settings for the admin rule on the API.
 *
 * @param adminScope scope that unlocks /api/admin/**
 * @param rolesClaim optional dot path to a claim with role names, e.g. "realm_access.roles"
 * @param adminRole  role name inside that claim that also unlocks /api/admin/**
 */
@ConfigurationProperties("app.security")
public record SecurityProperties(String adminScope, String rolesClaim, String adminRole) {

    public String adminScopeAuthority() {
        return "SCOPE_" + adminScope;
    }

    public String adminRoleAuthority() {
        return "ROLE_" + adminRole;
    }
}
