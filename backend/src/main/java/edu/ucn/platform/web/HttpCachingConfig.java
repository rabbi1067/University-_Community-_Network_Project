package edu.ucn.platform.web;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.boot.web.servlet.FilterRegistrationBean;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpHeaders;
import org.springframework.web.filter.OncePerRequestFilter;
import org.springframework.web.filter.ShallowEtagHeaderFilter;

import java.io.IOException;
import java.util.concurrent.TimeUnit;

/**
 * HTTP caching & content-hashing (ETag) rules for fast CDN/browser performance:
 *   - Public GET (/api/v1/public/**): Cache-Control public max-age=60, stale-while-revalidate=120 + ETag
 *   - Private API (/api/v1/**): Cache-Control: no-store (prevents leaking private data in shared caches)
 */
@Configuration
public class HttpCachingConfig {

    @Bean
    public FilterRegistrationBean<ShallowEtagHeaderFilter> etagFilter() {
        FilterRegistrationBean<ShallowEtagHeaderFilter> bean = new FilterRegistrationBean<>(new ShallowEtagHeaderFilter());
        bean.addUrlPatterns("/api/v1/public/*");
        bean.setOrder(10);
        return bean;
    }

    @Bean
    public OncePerRequestFilter cacheControlFilter() {
        return new OncePerRequestFilter() {
            @Override
            protected void doFilterInternal(
                    HttpServletRequest request,
                    HttpServletResponse response,
                    FilterChain filterChain
            ) throws ServletException, IOException {
                String path = request.getRequestURI();
                if ("GET".equalsIgnoreCase(request.getMethod()) && path.startsWith("/api/v1/public/")) {
                    response.setHeader(
                            HttpHeaders.CACHE_CONTROL,
                            CacheControl.maxAge(60, TimeUnit.SECONDS)
                                    .cachePublic()
                                    .staleWhileRevalidate(120, TimeUnit.SECONDS)
                                    .getHeaderValue()
                    );
                } else if (path.startsWith("/api/v1/")) {
                    response.setHeader(HttpHeaders.CACHE_CONTROL, CacheControl.noStore().getHeaderValue());
                }
                filterChain.doFilter(request, response);
            }
        };
    }
}
