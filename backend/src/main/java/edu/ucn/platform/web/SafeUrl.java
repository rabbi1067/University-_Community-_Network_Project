package edu.ucn.platform.web;

import edu.ucn.platform.error.ApiException;

import java.net.URI;

/**
 * Simple HTTPS-only URL validator to prevent javascript: XSS and unsafe links.
 */
public final class SafeUrl {

    private SafeUrl() {}

    public static boolean isHttpsUrl(String raw) {
        if (raw == null || raw.isBlank()) {
            return false;
        }
        try {
            URI uri = URI.create(raw.trim());
            return "https".equalsIgnoreCase(uri.getScheme()) && uri.getHost() != null && !uri.getHost().isBlank();
        } catch (IllegalArgumentException ex) {
            return false;
        }
    }

    public static void requireHttps(String raw) {
        if (!isHttpsUrl(raw)) {
            throw ApiException.badRequest("INVALID_URL", "URL must be a valid https:// link.");
        }
    }
}
