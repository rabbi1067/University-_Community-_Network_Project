package edu.ucn.identity;

import edu.ucn.platform.audit.AuditLogger;
import edu.ucn.platform.mail.MailSender;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.contains;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class PasswordAndVerificationControllerTest {

    @Mock UserRepository userRepository;
    @Mock AuthTokenService tokenService;
    @Mock MailSender mailSender;
    @Mock PasswordEncoder passwordEncoder;
    @Mock AuditLogger auditLogger;
    @Mock JdbcClient jdbc;

    PasswordAndVerificationController controller;

    @org.junit.jupiter.api.BeforeEach
    void setUp() {
        controller = new PasswordAndVerificationController(
                userRepository, tokenService, mailSender, passwordEncoder, auditLogger, jdbc, "http://localhost:5500"
        );
    }

    @Test
    void forgotPassword_unknownEmail_returnsGeneric202AndSendsNoMail() {
        when(userRepository.findByNormalizedEmail("ghost@seu.edu.bd")).thenReturn(Optional.empty());

        var res = controller.forgotPassword(new PasswordAndVerificationController.EmailOnlyRequest("Ghost@SEU.edu.bd"));

        assertThat(res.getStatusCode()).isEqualTo(HttpStatus.ACCEPTED);
        verify(mailSender, never()).sendEmail(any(), any(), any());
    }

    @Test
    void forgotPassword_activeUser_issuesHashedTokenAndSendsMail() {
        UUID userId = UUID.randomUUID();
        User user = org.mockito.Mockito.mock(User.class);
        when(user.isActive()).thenReturn(true);
        when(user.getId()).thenReturn(userId);
        when(user.getNormalizedEmail()).thenReturn("ok@seu.edu.bd");

        when(userRepository.findByNormalizedEmail("ok@seu.edu.bd")).thenReturn(Optional.of(user));
        when(tokenService.issueToken(eq(userId), eq(AuthTokenService.PURPOSE_PASSWORD_RESET), any())).thenReturn("raw-tok");

        var res = controller.forgotPassword(new PasswordAndVerificationController.EmailOnlyRequest("ok@seu.edu.bd"));

        assertThat(res.getStatusCode()).isEqualTo(HttpStatus.ACCEPTED);
        verify(mailSender).sendEmail(eq("ok@seu.edu.bd"), contains("Password Reset"), contains("raw-tok"));
    }

    @Test
    void resetPassword_validToken_updatesHashAndInvalidatesSession() {
        UUID userId = UUID.randomUUID();
        User user = new User("ok@seu.edu.bd", "oldHash");
        when(tokenService.consumeToken("valid-tok", AuthTokenService.PURPOSE_PASSWORD_RESET)).thenReturn(userId);
        when(userRepository.findById(userId)).thenReturn(Optional.of(user));
        when(passwordEncoder.encode("newStrongPass99")).thenReturn("newBcryptHash");

        MockHttpServletRequest req = new MockHttpServletRequest();
        MockHttpSession session = new MockHttpSession();
        req.setSession(session);

        var res = controller.resetPassword(
                new PasswordAndVerificationController.ResetPasswordRequest("valid-tok", "newStrongPass99"),
                req
        );

        assertThat(res.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(user.getPasswordHash()).isEqualTo("newBcryptHash");
        assertThat(session.isInvalid()).isTrue();
    }

    @Test
    void resendVerification_unknownEmail_returnsGeneric202() {
        when(userRepository.findByNormalizedEmail("none@seu.edu.bd")).thenReturn(Optional.empty());

        var res = controller.resendVerification(new PasswordAndVerificationController.EmailOnlyRequest("none@seu.edu.bd"));

        assertThat(res.getStatusCode()).isEqualTo(HttpStatus.ACCEPTED);
        verify(mailSender, never()).sendEmail(any(), any(), any());
    }
}
