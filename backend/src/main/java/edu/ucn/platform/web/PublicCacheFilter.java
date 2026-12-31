package edu.ucn.platform.web;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;

/**
 * Adds short-lived Edge CDN caching headers to safe read-only /api/v1/public/* GET responses
 * (excluding /ping and /search) so Vercel CDN serves repeated public traffic in ~30ms.
 * Never caches authenticated, personalized, or mutation requests.
 */
@Component
public class PublicCacheFilter extends OncePerRequestFilter {

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain
    ) throws ServletException, IOException {
        String path = request.getRequestURI();
        boolean cacheablePublicGet =
                "GET".equalsIgnoreCase(request.getMethod())
                && path != null
                && path.startsWith("/api/v1/public/")
                && !path.equals("/api/v1/public/ping")
                && !path.equals("/api/v1/public/search");

        if (cacheablePublicGet) {
            response.setHeader("Cache-Control", "public, max-age=30, s-maxage=60, stale-while-revalidate=120");
        }
        filterChain.doFilter(request, response);
    }
}
