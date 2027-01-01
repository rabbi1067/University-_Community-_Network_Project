package edu.ucn.platform.audit;

/**
 * Per-request forensic metadata holder (client IP & sanitized User-Agent) populated by RequestIdFilter.
 * Always cleared in a finally block so pooled servlet threads never leak context across requests.
 */
public final class AuditRequestContext {

    public record Snapshot(String ipAddress, String userAgent) {}

    private static final ThreadLocal<Snapshot> HOLDER = new ThreadLocal<>();

    private AuditRequestContext() {}

    public static void set(String ipAddress, String userAgent) {
        HOLDER.set(new Snapshot(
                truncate(ipAddress, 64),
                truncate(userAgent, 255)
        ));
    }

    public static Snapshot get() {
        return HOLDER.get();
    }

    public static void clear() {
        HOLDER.remove();
    }

    private static String truncate(String s, int max) {
        if (s == null) return null;
        String t = s.trim();
        if (t.isEmpty()) return null;
        return t.length() > max ? t.substring(0, max) : t;
    }
}
