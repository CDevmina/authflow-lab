package io.github.cdevmina.authflowlab;

import static org.hamcrest.Matchers.containsString;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.oidcLogin;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.header;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withStatus;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.client.AutoConfigureMockRestServiceServer;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpStatus;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.test.web.servlet.MockMvc;

/** The demo page forwards the user's access token and explains a 403 in plain words. */
@SpringBootTest
@AutoConfigureMockMvc
@AutoConfigureMockRestServiceServer
@ActiveProfiles("test")
@Import(TestClientRegistrations.class)
class ApiDemoPageTest {

    @Autowired
    MockMvc mvc;

    @Autowired
    MockRestServiceServer api;

    @Test
    void forbiddenAdminCallIsExplained() throws Exception {
        api.expect(requestTo("http://localhost:8080/api/admin/report"))
            .andExpect(header("Authorization", "Bearer access-token"))
            .andRespond(withStatus(HttpStatus.FORBIDDEN).header("WWW-Authenticate",
                "Bearer error=\"insufficient_scope\""));

        mvc.perform(get("/api-demo").param("call", "admin")
                .with(oidcLogin().clientRegistration(TestClientRegistrations.idp())))
            .andExpect(status().isOk())
            .andExpect(content().string(containsString("Being logged in is not the same as being allowed")))
            .andExpect(content().string(containsString("insufficient_scope")));
        api.verify();
    }
}
