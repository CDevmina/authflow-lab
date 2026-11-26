package io.github.cdevmina.authflowlab.tokens;

import java.io.IOException;
import java.io.InputStreamReader;
import java.io.UncheckedIOException;
import java.nio.charset.StandardCharsets;
import java.util.Properties;
import java.util.Set;

import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Component;

/** Looks up the plain-language meaning of a claim from claims.properties. */
@Component
public class ClaimExplainer {

    static final Set<String> TIME_CLAIMS = Set.of("exp", "iat", "nbf", "auth_time", "updated_at");
    private static final String UNKNOWN =
        "No built-in explanation. This is a provider-specific or custom claim.";

    private final Properties text = new Properties();

    public ClaimExplainer() {
        try (var in = new InputStreamReader(new ClassPathResource("claims.properties").getInputStream(),
                StandardCharsets.UTF_8)) {
            text.load(in);
        } catch (IOException e) {
            throw new UncheckedIOException("claims.properties missing from the classpath", e);
        }
    }

    public String claim(String name) {
        return text.getProperty(name, UNKNOWN);
    }

    public String header(String name) {
        return text.getProperty("header." + name, UNKNOWN);
    }

    public boolean isTime(String name) {
        return TIME_CLAIMS.contains(name);
    }
}
