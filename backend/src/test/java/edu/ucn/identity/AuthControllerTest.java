package edu.ucn.identity;

import edu.ucn.platform.error.ApiException;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.Optional;
import java.util.Set;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AuthControllerTest {

    @Mock UserRepository userRepository;
    @Mock StudentProfileRepository profileRepository;
    @Mock PasswordEncoder passwordEncoder;
    @Mock JdbcScopeAuthorization scopeAuth;
    @Mock JdbcClient jdbc;
    @Mock edu.ucn.platform.audit.AuditLogger auditLogger;

    @InjectMocks AuthController authController;

    @Test
    void register_duplicateEmail_throwsConflict() {
        when(userRepository.existsByNormalizedEmail("dup@seu.edu.bd")).thenReturn(true);

        assertThatThrownBy(() -> authController.register(
                new AuthController.RegisterRequest("Dup@SEU.edu.bd", "strongpass123", "Student", "01711223344", "dhaka", "Dhaka", null)
        )).isInstanceOf(ApiException.class).hasMessageContaining("email already exists");
    }

    @Test
    void register_duplicatePhone_throwsConflict() {
        when(userRepository.existsByNormalizedEmail("new@seu.edu.bd")).thenReturn(false);
        when(profileRepository.existsByPhone("01711223344")).thenReturn(true);

        assertThatThrownBy(() -> authController.register(
                new AuthController.RegisterRequest("new@seu.edu.bd", "strongpass123", "Student", "+8801711-223344", "dhaka", "Dhaka", null)
        )).isInstanceOf(ApiException.class).hasMessageContaining("phone number already exists");
    }

    @Test
    void register_invalidPhone_throwsBadRequest() {
        assertThatThrownBy(() -> authController.register(
                new AuthController.RegisterRequest("new@seu.edu.bd", "strongpass123", "Student", "12345", "dhaka", "Dhaka", null)
        )).isInstanceOf(ApiException.class).hasMessageContaining("valid Bangladesh phone");
    }

    @Test
    void normalizeBdPhone_acceptsStandardAndCountryCode() {
        assertThat(AuthController.normalizeBdPhone("+880 1711-223344")).isEqualTo("01711223344");
        assertThat(AuthController.normalizeBdPhone("01812345678")).isEqualTo("01812345678");
    }

    @Test
    void login_wrongPassword_returnsGeneric401() {
        User user = new User("user@seu.edu.bd", "$2a$12$hash");
        when(userRepository.findByNormalizedEmail("user@seu.edu.bd")).thenReturn(Optional.of(user));
        when(passwordEncoder.matches("wrongpass", user.getPasswordHash())).thenReturn(false);

        assertThatThrownBy(() -> authController.login(
                new AuthController.LoginRequest("user@seu.edu.bd", "wrongpass"),
                new MockHttpServletRequest()
        ))
                .isInstanceOf(ApiException.class)
                .satisfies(ex -> assertThat(((ApiException) ex).getStatus()).isEqualTo(HttpStatus.UNAUTHORIZED));
    }

    @Test
    void login_suspendedAccount_returnsGeneric401() {
        User user = new User("suspended@seu.edu.bd", "$2a$12$hash");
        user.changeStatus("SUSPENDED");
        when(userRepository.findByNormalizedEmail("suspended@seu.edu.bd")).thenReturn(Optional.of(user));
        when(passwordEncoder.matches("rightpass", user.getPasswordHash())).thenReturn(true);

        assertThatThrownBy(() -> authController.login(
                new AuthController.LoginRequest("suspended@seu.edu.bd", "rightpass"),
                new MockHttpServletRequest()
        ))
                .isInstanceOf(ApiException.class)
                .hasMessageContaining("Invalid email or password");
    }

    @Test
    void login_validCredentials_rotatesSession() {
        UUID userId = UUID.randomUUID();
        User user = mock(User.class);
        when(user.getId()).thenReturn(userId);
        when(user.getNormalizedEmail()).thenReturn("ok@seu.edu.bd");
        when(user.getPasswordHash()).thenReturn("$2a$12$hash");
        when(user.isActive()).thenReturn(true);

        when(userRepository.findByNormalizedEmail("ok@seu.edu.bd")).thenReturn(Optional.of(user));
        when(passwordEncoder.matches("rightpass", "$2a$12$hash")).thenReturn(true);
        when(scopeAuth.findRoles(userId)).thenReturn(Set.of("STUDENT"));
        when(profileRepository.findByUserId(userId)).thenReturn(Optional.empty());

        MockHttpServletRequest request = new MockHttpServletRequest();
        MockHttpSession oldSession = new MockHttpSession();
        request.setSession(oldSession);

        var response = authController.login(new AuthController.LoginRequest("ok@seu.edu.bd", "rightpass"), request);

        assertThat(oldSession.isInvalid()).isTrue();
        assertThat(request.getSession(false)).isNotNull();
        assertThat(response.get("verificationStatus")).isEqualTo("UNDER_REVIEW");
    }

    @Test
    void logout_invalidatesExistingSession() {
        MockHttpServletRequest request = new MockHttpServletRequest();
        MockHttpSession session = new MockHttpSession();
        request.setSession(session);

        var res = authController.logout(request, null);

        assertThat(res.getStatusCode().value()).isEqualTo(204);
        assertThat(session.isInvalid()).isTrue();
    }
}
