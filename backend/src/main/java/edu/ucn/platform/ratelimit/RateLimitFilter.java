package edu.ucn.platform.ratelimit;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.nio.charset.StandardCharsets;

/**
 * Enforces API rate limits and returns 429 Too Many Requests with Retry-After.
 * Note: Uses request.getRemoteAddr() rather than untrusted X-Forwarded-For headers.
 */
@Component
public class RateLimitFilter extends OncePerRequestFilter {

    private final RateLimiter rateLimiter;

    public RateLimitFilter(RateLimiter rateLimiter) {
        this.rateLimiter = rateLimiter;
    }

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain
    ) throws ServletException, IOException {
        String path = request.getRequestURI();
        if (path != null && (path.startsWith("/actuator/") || "/api/v1/public/ping".equals(path))) {
            filterChain.doFilter(request, response);
            return;
        }

        String remoteAddr = request.getRemoteAddr() != null ? request.getRemoteAddr() : "unknown";
        int limit = 120;
        int windowSeconds = 60;
        String bucket = "api:" + remoteAddr;

        if ("/api/v1/auth/login".equals(path) && "POST".equalsIgnoreCase(request.getMethod())) {
            limit = 5;
            bucket = "login:" + remoteAddr;
        } else if ("/api/v1/auth/google".equals(path) && "POST".equalsIgnoreCase(request.getMethod())) {
            limit = 10;
            bucket = "google-auth:" + remoteAddr;
        } else if (path != null && (path.startsWith("/api/v1/auth/password/") || path.startsWith("/api/v1/auth/email/"))) {
            limit = 3;
            bucket = "auth-token:" + remoteAddr;
        } else if ("/api/v1/auth/register".equals(path) && "POST".equalsIgnoreCase(request.getMethod())) {
            limit = 10;
            bucket = "register:" + remoteAddr;
        } else if ("/api/v1/media/upload".equals(path) && "POST".equalsIgnoreCase(request.getMethod())) {
            limit = 5;
            bucket = "upload:" + (request.getUserPrincipal() != null ? request.getUserPrincipal().getName() : remoteAddr);
        } else if ("/api/v1/public/search".equals(path)) {
            limit = 30;
            bucket = "search:" + remoteAddr;
        } else if (path != null && path.startsWith("/api/v1/public/")) {
            bucket = "public:" + remoteAddr;
        } else if (request.getUserPrincipal() != null) {
            bucket = "user:" + request.getUserPrincipal().getName();
        }

        if (!rateLimiter.tryAcquire(bucket, limit, windowSeconds)) {
            response.setStatus(HttpStatus.TOO_MANY_REQUESTS.value());
            response.setCharacterEncoding(StandardCharsets.UTF_8.name());
            response.setHeader("Retry-After", String.valueOf(windowSeconds));
            response.setContentType(MediaType.APPLICATION_JSON_VALUE);
            response.getWriter().write("""
                {"type":"about:blank","title":"Too Many Requests","status":429,"code":"RATE_LIMITED","detail":"Too many requests. Please try again shortly."}
                """);
            return;
        }

        filterChain.doFilter(request, response);
    }
}
