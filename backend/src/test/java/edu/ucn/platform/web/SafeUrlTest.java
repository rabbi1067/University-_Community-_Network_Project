package edu.ucn.platform.web;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class SafeUrlTest {

    @Test
    void isHttpsUrl_acceptsValidHttps() {
        assertThat(SafeUrl.isHttpsUrl("https://careers.seu.edu.bd/jobs/1")).isTrue();
    }

    @Test
    void isHttpsUrl_rejectsHttpJavascriptAndBlank() {
        assertThat(SafeUrl.isHttpsUrl("http://insecure.example.com")).isFalse();
        assertThat(SafeUrl.isHttpsUrl("javascript:alert(1)")).isFalse();
        assertThat(SafeUrl.isHttpsUrl("data:text/html,<script>")).isFalse();
        assertThat(SafeUrl.isHttpsUrl("https://")).isFalse();
        assertThat(SafeUrl.isHttpsUrl("   ")).isFalse();
        assertThat(SafeUrl.isHttpsUrl(null)).isFalse();
    }
}
