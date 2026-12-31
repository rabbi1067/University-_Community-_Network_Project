package edu.ucn.identity;

import edu.ucn.platform.error.ApiException;
import org.junit.jupiter.api.Test;
import org.springframework.jdbc.core.simple.JdbcClient;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.mock;

class AuthTokenServiceTest {

    @Test
    void generateRawToken_createsHighEntropyUrlSafeToken() {
        String t1 = AuthTokenService.generateRawToken();
        String t2 = AuthTokenService.generateRawToken();

        assertThat(t1).isNotEqualTo(t2);
        assertThat(t1.length()).isGreaterThanOrEqualTo(43);
        assertThat(t1).matches("^[A-Za-z0-9_-]+$");
    }

    @Test
    void sha256Hex_isDeterministicAnd64Chars() {
        String h1 = AuthTokenService.sha256Hex("sample-token");
        String h2 = AuthTokenService.sha256Hex("sample-token");

        assertThat(h1).isEqualTo(h2);
        assertThat(h1).hasSize(64).matches("^[0-9a-f]{64}$");
    }

    @Test
    void consumeToken_blankToken_throwsBadRequest() {
        AuthTokenService service = new AuthTokenService(mock(JdbcClient.class));

        assertThatThrownBy(() -> service.consumeToken("  ", AuthTokenService.PURPOSE_PASSWORD_RESET))
                .isInstanceOf(ApiException.class)
                .hasMessageContaining("invalid or has expired");
    }
}
