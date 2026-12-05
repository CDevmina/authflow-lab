package io.github.cdevmina.authflowlab;

import static org.hamcrest.Matchers.allOf;
import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.startsWith;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.oidcLogin;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.redirectedUrlPattern;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.List;
import java.util.Map;

import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextImpl;
import org.springframework.security.oauth2.client.authentication.OAuth2AuthenticationToken;
import org.springframework.security.oauth2.core.user.DefaultOAuth2User;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Import(TestClientRegistrations.class)
class SecurityRulesTest {

    @Autowired
    MockMvc mvc;

    @Nested
    class Api {

        @Test
        void noTokenGets401() throws Exception {
            mvc.perform(get("/api/me"))
                .andExpect(status().isUnauthorized())
                .andExpect(header().string("WWW-Authenticate", startsWith("Bearer")));
        }

        @Test
        void anyValidTokenCanCallMe() throws Exception {
            mvc.perform(get("/api/me").with(jwt().jwt(j -> j.subject("bob").claim("scope", "openid profile"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.subject").value("bob"));
        }

        @Test
        void userWithoutAdminScopeGets403() throws Exception {
            mvc.perform(get("/api/admin/report").with(jwt().jwt(j -> j.claim("scope", "openid profile"))))
                .andExpect(status().isForbidden())
                .andExpect(header().string("WWW-Authenticate", containsString("insufficient_scope")));
        }

        @Test
        void adminScopeCanCallAdmin() throws Exception {
            mvc.perform(get("/api/admin/report")
                    .with(jwt().authorities(new SimpleGrantedAuthority("SCOPE_authflow:admin"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.report").exists());
        }

        @Test
        void adminRoleCanCallAdmin() throws Exception {
            mvc.perform(get("/api/admin/report").with(jwt().authorities(new SimpleGrantedAuthority("ROLE_admin"))))
                .andExpect(status().isOk());
        }

        @Test
        void browserSessionIsNotEnoughForTheApi() throws Exception {
            // A logged-in browser session must not unlock the API. Only a bearer token does.
            var user = new DefaultOAuth2User(List.of(new SimpleGrantedAuthority("SCOPE_authflow:admin")),
                Map.of("sub", "alice"), "sub");
            var session = new MockHttpSession();
            session.setAttribute(HttpSessionSecurityContextRepository.SPRING_SECURITY_CONTEXT_KEY,
                new SecurityContextImpl(new OAuth2AuthenticationToken(user, user.getAuthorities(), "idp")));

            mvc.perform(get("/api/admin/report").session(session))
                .andExpect(status().isUnauthorized());
        }
    }

    @Nested
    class Web {

        @Test
        void homeAndHealthArePublic() throws Exception {
            mvc.perform(get("/")).andExpect(status().isOk());
            mvc.perform(get("/actuator/health")).andExpect(status().isOk());
        }

        @Test
        void homePageAssetsArePublic() throws Exception {
            // The home page is public, so its script, logo and favicon must load before login too.
            mvc.perform(get("/js/app.js")).andExpect(status().isOk());
            mvc.perform(get("/img/logo.svg")).andExpect(status().isOk());
            mvc.perform(get("/favicon.svg")).andExpect(status().isOk());
        }

        @Test
        void protectedPageRedirectsToProvider() throws Exception {
            mvc.perform(get("/tokens"))
                .andExpect(status().is3xxRedirection())
                .andExpect(redirectedUrlPattern("**/oauth2/authorization/idp"));
        }

        @Test
        void authorizationRequestUsesPkce() throws Exception {
            mvc.perform(get("/oauth2/authorization/idp"))
                .andExpect(status().is3xxRedirection())
                .andExpect(header().string("Location", allOf(
                    startsWith("https://idp.example/authorize"),
                    containsString("response_type=code"),
                    containsString("code_challenge="),
                    containsString("code_challenge_method=S256"),
                    containsString("state="))));
        }

        @Test
        void logoutEndsSessionAtProvider() throws Exception {
            mvc.perform(post("/logout").with(oidcLogin().clientRegistration(TestClientRegistrations.idp())).with(csrf()))
                .andExpect(status().is3xxRedirection())
                .andExpect(header().string("Location", allOf(
                    startsWith(TestClientRegistrations.END_SESSION),
                    containsString("id_token_hint="),
                    containsString("post_logout_redirect_uri=http://localhost/"))));
        }

        @Test
        void logoutWithoutCsrfTokenIsRejected() throws Exception {
            mvc.perform(post("/logout").with(oidcLogin()))
                .andExpect(status().isForbidden());
        }
    }
}
