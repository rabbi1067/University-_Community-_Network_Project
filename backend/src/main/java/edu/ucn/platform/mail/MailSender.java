package edu.ucn.platform.mail;

/**
 * DIP + LSP Port for sending transactional emails (verification, password reset).
 * Local dev uses {@link LoggingMailSender}.
 * Production plugs in SMTP / Resend / SendGrid without changing any auth business logic.
 */
public interface MailSender {

    void sendEmail(String recipientEmail, String subject, String body);
}
