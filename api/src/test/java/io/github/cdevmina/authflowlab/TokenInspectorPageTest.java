package io.github.cdevmina.authflowlab;

import static org.hamcrest.Matchers.containsString;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.oauth2Client;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.oidcLogin;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.Instant;
import java.util.Set;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.security.oauth2.core.OAuth2AccessToken;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import io.github.cdevmina.authflowlab.tokens.TokenDecoderTest;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Import(TestClientRegistrations.class)
class TokenInspectorPageTest {

    @Autowired
    MockMvc mvc;

    private static final String ID_TOKEN = jwt("{\"sub\":\"alice\",\"nonce\":\"n-123\",\"aud\":\"test-client\"}");

    private static String jwt(String payload) {
        return TokenDecoderTest.jwt("{\"alg\":\"RS256\"}", payload);
    }

    @Test
    void showsDecodedIdTokenAndOpaqueAccessToken() throws Exception {
        var login = oidcLogin()
            .clientRegistration(TestClientRegistrations.idp())
            .idToken(t -> t.tokenValue(ID_TOKEN).subject("alice").claim("nonce", "n-123"));
        var client = oauth2Client().clientRegistration(TestClientRegistrations.idp()).principalName("alice")
            .accessToken(new OAuth2AccessToken(OAuth2AccessToken.TokenType.BEARER, "opaque-123",
                Instant.now(), Instant.now().plusSeconds(300), Set.of("openid", "profile")));

        mvc.perform(get("/tokens").with(login).with(client))
            .andExpect(status().isOk())
            .andExpect(content().string(containsString("nonce")))
            .andExpect(content().string(containsString("proves the ID token belongs to this login")))
            .andExpect(content().string(containsString("This token is <strong>opaque</strong>")))
            .andExpect(content().string(containsString("not allowed")));
    }

    @Test
    void adminScopeShowsAllowed() throws Exception {
        var login = oidcLogin()
            .clientRegistration(TestClientRegistrations.idp())
            .idToken(t -> t.tokenValue(ID_TOKEN).subject("alice"));
        var client = oauth2Client().clientRegistration(TestClientRegistrations.idp()).principalName("alice")
            .accessToken(new OAuth2AccessToken(OAuth2AccessToken.TokenType.BEARER,
                jwt("{\"scope\":\"openid authflow:admin\"}"),
                Instant.now(), Instant.now().plusSeconds(300), Set.of("openid", "authflow:admin")));

        mvc.perform(get("/tokens").with(login).with(client))
            .andExpect(status().isOk())
            .andExpect(content().string(containsString("badge ok")))
            .andExpect(content().string(containsString("Scopes. The permissions this token carries")));
    }
}
