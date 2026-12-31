package edu.ucn.platform.error;

import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.mock.web.MockHttpServletRequest;

import static org.assertj.core.api.Assertions.assertThat;

class GlobalExceptionHandlerTest {

    private final GlobalExceptionHandler handler = new GlobalExceptionHandler();

    @Test
    void handleApi_preservesStatusCodeAndMessage() {
        MockHttpServletRequest req = new MockHttpServletRequest();
        req.setAttribute("requestId", "req-123");

        ResponseEntity<ProblemResponse> res = handler.handleApi(
                ApiException.notFound("ASSOCIATION_NOT_FOUND", "Association not found."), req);

        assertThat(res.getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND);
        assertThat(res.getBody()).isNotNull();
        assertThat(res.getBody().code()).isEqualTo("ASSOCIATION_NOT_FOUND");
        assertThat(res.getBody().requestId()).isEqualTo("req-123");
    }

    @Test
    void handleDataIntegrity_returns409WithoutLeakingSql() {
        ResponseEntity<ProblemResponse> res = handler.handleDataIntegrity(new MockHttpServletRequest());

        assertThat(res.getStatusCode()).isEqualTo(HttpStatus.CONFLICT);
        assertThat(res.getBody().code()).isEqualTo("DATA_CONFLICT");
        assertThat(res.getBody().detail()).doesNotContain("SELECT").doesNotContain("constraint");
    }

    @Test
    void handleMalformedJson_returns400() {
        ResponseEntity<ProblemResponse> res = handler.handleMalformedJson(new MockHttpServletRequest());

        assertThat(res.getStatusCode()).isEqualTo(HttpStatus.BAD_REQUEST);
        assertThat(res.getBody().code()).isEqualTo("MALFORMED_JSON");
    }

    @Test
    void handleMethodNotAllowed_returns405() {
        ResponseEntity<ProblemResponse> res = handler.handleMethodNotAllowed(new MockHttpServletRequest());

        assertThat(res.getStatusCode()).isEqualTo(HttpStatus.METHOD_NOT_ALLOWED);
        assertThat(res.getBody().code()).isEqualTo("METHOD_NOT_ALLOWED");
    }

    @Test
    void handleConflict_returns409StaleVersion() {
        ResponseEntity<ProblemResponse> res = handler.handleConflict(new MockHttpServletRequest());

        assertThat(res.getStatusCode()).isEqualTo(HttpStatus.CONFLICT);
        assertThat(res.getBody().code()).isEqualTo("STALE_VERSION");
    }

    @Test
    void handleDenied_returns403AccessDenied() {
        ResponseEntity<ProblemResponse> res = handler.handleDenied(new MockHttpServletRequest());

        assertThat(res.getStatusCode()).isEqualTo(HttpStatus.FORBIDDEN);
        assertThat(res.getBody().code()).isEqualTo("ACCESS_DENIED");
    }

    @Test
    void handleUnexpected_hidesInternalStackTrace() {
        ResponseEntity<ProblemResponse> res = handler.handleUnexpected(new RuntimeException("DB secret leaked"), new MockHttpServletRequest());

        assertThat(res.getStatusCode()).isEqualTo(HttpStatus.INTERNAL_SERVER_ERROR);
        assertThat(res.getBody().detail()).doesNotContain("DB secret");
        assertThat(res.getBody().code()).isEqualTo("INTERNAL_ERROR");
    }
}
