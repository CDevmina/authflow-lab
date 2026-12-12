package io.github.cdevmina.authflowlab;

import java.util.Map;

import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.security.oauth2.client.registration.ClientRegistration;
import org.springframework.security.oauth2.client.registration.ClientRegistrationRepository;
import org.springframework.security.oauth2.client.registration.InMemoryClientRegistrationRepository;
import org.springframework.security.oauth2.core.AuthorizationGrantType;

/** A fake provider with an end_session_endpoint, so login and logout can be tested offline. */
@TestConfiguration
public class TestClientRegistrations {

    public static final String END_SESSION = "https://idp.example/oidc/logout";

    public static ClientRegistration idp() {
        return ClientRegistration.withRegistrationId("idp")
            .clientId("test-client")
            .clientSecret("not-a-real-secret")
            .authorizationGrantType(AuthorizationGrantType.AUTHORIZATION_CODE)
            .redirectUri("{baseUrl}/login/oauth2/code/{registrationId}")
            .scope("openid", "profile")
            .authorizationUri("https://idp.example/authorize")
            .tokenUri("https://idp.example/token")
            .jwkSetUri("https://idp.example/jwks")
            .userInfoUri("https://idp.example/userinfo")
            .userNameAttributeName("sub")
            .issuerUri("https://idp.example")
            .providerConfigurationMetadata(Map.of("end_session_endpoint", END_SESSION))
            .build();
    }

    @Bean
    ClientRegistrationRepository clientRegistrationRepository() {
        return new InMemoryClientRegistrationRepository(idp());
    }
}
