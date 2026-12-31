package edu.ucn.platform.ratelimit;

/**
 * DIP Port for rate limiting.
 * Local dev uses {@link InMemoryRateLimiter}.
 * Multi-replica production swaps in a Redis-backed atomic limiter without changing the filter.
 */
public interface RateLimiter {

    /**
     * @param key    rate-limit bucket key (e.g. client IP or user ID)
     * @param limit  max requests allowed in the window
     * @param windowSeconds window size in seconds
     * @return true if allowed, false if rate-limited (429)
     */
    boolean tryAcquire(String key, int limit, int windowSeconds);
}
