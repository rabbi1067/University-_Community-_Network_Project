package edu.ucn.platform.web;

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
}
