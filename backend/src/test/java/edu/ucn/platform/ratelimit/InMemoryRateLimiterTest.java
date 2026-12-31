package edu.ucn.platform.ratelimit;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class InMemoryRateLimiterTest {

    @Test
    void tryAcquire_allowsUpToLimitAndBlocksExtra() {
        InMemoryRateLimiter limiter = new InMemoryRateLimiter();

        assertThat(limiter.tryAcquire("user:1", 2, 60)).isTrue();
        assertThat(limiter.tryAcquire("user:1", 2, 60)).isTrue();
        assertThat(limiter.tryAcquire("user:1", 2, 60)).isFalse();
    }

    @Test
    void tryAcquire_isolatesDifferentKeys() {
        InMemoryRateLimiter limiter = new InMemoryRateLimiter();

        assertThat(limiter.tryAcquire("ip:a", 1, 60)).isTrue();
        assertThat(limiter.tryAcquire("ip:a", 1, 60)).isFalse();
        assertThat(limiter.tryAcquire("ip:b", 1, 60)).isTrue();
    }
}
