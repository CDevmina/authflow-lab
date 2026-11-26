package io.github.cdevmina.authflowlab.web;

import java.util.Map;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.security.oauth2.client.OAuth2AuthorizedClient;
import org.springframework.security.oauth2.client.annotation.RegisteredOAuth2AuthorizedClient;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.client.RestClient;

/**
 * Calls this app's own API from the server side, sending the user's access token as a bearer
 * token, and shows exactly what came back. The browser never sees the token.
 */
@Controller
public class ApiDemoController {

    static final Map<String, String> ENDPOINTS = Map.of(
        "me", "/api/me",
        "admin", "/api/admin/report");

    private final RestClient api;

    public ApiDemoController(RestClient.Builder builder, @Value("${app.api-base-url}") String baseUrl) {
        this.api = builder.baseUrl(baseUrl).build();
    }

    @GetMapping("/api-demo")
    public String demo(@RequestParam(required = false) String call,
                       @RegisteredOAuth2AuthorizedClient OAuth2AuthorizedClient client,
                       Model model) {
        String path = call == null ? null : ENDPOINTS.get(call);
        if (path != null) {
            model.addAttribute("result", callApi(path, client.getAccessToken().getTokenValue()));
        }
        return "api-demo";
    }

    private ApiResult callApi(String path, String accessToken) {
        return api.get().uri(path)
            .headers(h -> h.setBearerAuth(accessToken))
            .exchange((request, response) -> new ApiResult(
                "GET " + path,
                response.getStatusCode().value(),
                new String(response.getBody().readAllBytes()),
                response.getHeaders().getFirst(HttpHeaders.WWW_AUTHENTICATE)));
    }

    public record ApiResult(String request, int status, String body, String wwwAuthenticate) {

        public boolean ok() {
            return status >= 200 && status < 300;
        }

        public String meaning() {
            return switch (status) {
                case 200 -> "Allowed. The API checked the token's signature, issuer, audience and expiry, "
                    + "and the token had the permission this endpoint needs.";
                case 401 -> "Not authenticated. The API could not accept the token at all: it is missing, "
                    + "expired, signed by someone else, or meant for a different audience.";
                case 403 -> "Forbidden. The token is valid, so the API knows who you are, but it does not "
                    + "carry the admin scope or role. Being logged in is not the same as being allowed.";
                default -> "Unexpected response from the API.";
            };
        }
    }
}
