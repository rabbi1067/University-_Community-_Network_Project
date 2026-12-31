package edu.ucn.platform.web;

import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockFilterChain;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;

import static org.assertj.core.api.Assertions.assertThat;

class RequestIdFilterTest {

    private final RequestIdFilter filter = new RequestIdFilter();

    @Test
    void doFilter_validHeader_isPreserved() throws Exception {
        MockHttpServletRequest req = new MockHttpServletRequest();
        req.addHeader("X-Request-ID", "trace_abc-123.0");
        MockHttpServletResponse res = new MockHttpServletResponse();

        filter.doFilter(req, res, new MockFilterChain());

        assertThat(res.getHeader("X-Request-ID")).isEqualTo("trace_abc-123.0");
    }

    @Test
    void doFilter_maliciousHeaderWithCrlf_isReplacedWithSafeUuid() throws Exception {
        MockHttpServletRequest req = new MockHttpServletRequest();
        req.addHeader("X-Request-ID", "bad\r\nSet-Cookie: evil=1");
        MockHttpServletResponse res = new MockHttpServletResponse();

        filter.doFilter(req, res, new MockFilterChain());

        String out = res.getHeader("X-Request-ID");
        assertThat(out).doesNotContain("\r").doesNotContain("\n").doesNotContain("evil");
        assertThat(out).matches("^[0-9a-f-]{36}$");
    }
}
