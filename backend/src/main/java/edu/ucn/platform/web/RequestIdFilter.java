package edu.ucn.platform.web;

import edu.ucn.platform.audit.AuditRequestContext;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.UUID;
import java.util.regex.Pattern;

/**
 * Assigns a sanitized correlation ID (X-Request-ID) and populates forensic IP/User-Agent
 * context for audit logging on every HTTP request.
 */
@Component
public class RequestIdFilter extends OncePerRequestFilter {

    private static final String HEADER = "X-Request-ID";
    private static final Pattern SAFE_ID = Pattern.compile("^[A-Za-z0-9._-]{1,64}$");
    private static final Pattern SAFE_IP = Pattern.compile("^[0-9a-fA-F:.]{2,64}$");

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain
    ) throws ServletException, IOException {
        String incoming = request.getHeader(HEADER);
        String requestId = (incoming != null && SAFE_ID.matcher(incoming.trim()).matches())
                ? incoming.trim()
                : UUID.randomUUID().toString();

        request.setAttribute("requestId", requestId);
        response.setHeader(HEADER, requestId);

        String clientIp = extractClientIp(request);
        String userAgent = request.getHeader("User-Agent");
        AuditRequestContext.set(clientIp, userAgent);

        try {
            filterChain.doFilter(request, response);
        } finally {
            AuditRequestContext.clear();
        }
    }

    private String extractClientIp(HttpServletRequest request) {
        String xff = request.getHeader("X-Forwarded-For");
        if (xff != null && !xff.isBlank()) {
            String first = xff.split(",")[0].trim();
            if (SAFE_IP.matcher(first).matches()) return first;
        }
        String realIp = request.getHeader("X-Real-IP");
        if (realIp != null && SAFE_IP.matcher(realIp.trim()).matches()) {
            return realIp.trim();
        }
        String remote = request.getRemoteAddr();
        return (remote != null && SAFE_IP.matcher(remote.trim()).matches()) ? remote.trim() : "unknown";
    }
}
