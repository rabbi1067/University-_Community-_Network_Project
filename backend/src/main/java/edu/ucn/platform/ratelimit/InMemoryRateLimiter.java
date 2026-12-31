package edu.ucn.platform.ratelimit;

import org.springframework.stereotype.Component;

import java.time.Instant;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicInteger;

/**
 * Thread-safe fixed-window limiter with bounded memory for local/single-instance use.
 * Prunes expired buckets when the map grows large to prevent memory exhaustion (DoS).
 * For multi-replica production scaling, replace with a Redis-backed {@link RateLimiter} bean.
 */
@Component
public class InMemoryRateLimiter implements RateLimiter {

    private static final int MAX_BUCKETS_BEFORE_CLEANUP = 10_000;

    private record WindowBucket(long windowEpoch, AtomicInteger count) {}

    private final ConcurrentHashMap<String, WindowBucket> buckets = new ConcurrentHashMap<>();

    @Override
    public boolean tryAcquire(String key, int limit, int windowSeconds) {
        if (windowSeconds <= 0 || limit <= 0) {
            return false;
        }
        long currentWindow = Instant.now().getEpochSecond() / windowSeconds;

        if (buckets.size() > MAX_BUCKETS_BEFORE_CLEANUP) {
            buckets.entrySet().removeIf(entry -> entry.getValue().windowEpoch() < currentWindow);
        }

        WindowBucket bucket = buckets.compute(key, (k, existing) -> {
            if (existing == null || existing.windowEpoch() != currentWindow) {
                return new WindowBucket(currentWindow, new AtomicInteger(1));
            }
            existing.count().incrementAndGet();
            return existing;
        });
        return bucket.count().get() <= limit;
    }
}
