package io.github.cdevmina.authflowlab.web;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.client.OAuth2AuthorizedClient;
import org.springframework.security.oauth2.client.annotation.RegisteredOAuth2AuthorizedClient;
import org.springframework.security.oauth2.core.oidc.user.OidcUser;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;

import io.github.cdevmina.authflowlab.config.SecurityProperties;
import io.github.cdevmina.authflowlab.tokens.DecodedToken;
import io.github.cdevmina.authflowlab.tokens.TokenDecoder;

@Controller
public class TokenController {

    private final TokenDecoder decoder;
    private final SecurityProperties props;

    public TokenController(TokenDecoder decoder, SecurityProperties props) {
        this.decoder = decoder;
        this.props = props;
    }

    @GetMapping("/tokens")
    public String tokens(@AuthenticationPrincipal OidcUser user,
                         @RegisteredOAuth2AuthorizedClient OAuth2AuthorizedClient client,
                         Model model) {
        DecodedToken access = decoder.decode(client.getAccessToken().getTokenValue());
        model.addAttribute("provider", client.getClientRegistration().getClientName());
        model.addAttribute("idToken", decoder.decode(user.getIdToken().getTokenValue()));
        model.addAttribute("accessToken", access);
        model.addAttribute("grantedScopes", String.join(" ", client.getAccessToken().getScopes()));
        model.addAttribute("hasRefreshToken", client.getRefreshToken() != null);
        model.addAttribute("adminScope", props.adminScope());
        model.addAttribute("canCallAdmin", client.getAccessToken().getScopes().contains(props.adminScope()));
        return "tokens";
    }
}
