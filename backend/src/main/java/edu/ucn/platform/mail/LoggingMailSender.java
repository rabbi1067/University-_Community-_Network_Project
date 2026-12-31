package edu.ucn.platform.mail;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

/**
 * Safe local fallback adapter for {@link MailSender}.
 * Security rule: NEVER log raw tokens, passwords, or email body secrets.
 */
@Component
public class LoggingMailSender implements MailSender {

    private static final Logger log = LoggerFactory.getLogger(LoggingMailSender.class);

    @Override
    public void sendEmail(String recipientEmail, String subject, String body) {
        log.info("Mail delivery queued (local adapter — configure SMTP/provider for production). subject='{}'", subject);
    }
}
