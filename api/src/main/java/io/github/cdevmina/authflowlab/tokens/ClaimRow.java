package io.github.cdevmina.authflowlab.tokens;

/**
 * One line in the inspector table.
 *
 * @param name        claim name, e.g. "exp"
 * @param value       value as shown on screen
 * @param when        readable time for timestamp claims, otherwise null
 * @param explanation plain-language meaning
 */
public record ClaimRow(String name, String value, String when, String explanation) {
}
