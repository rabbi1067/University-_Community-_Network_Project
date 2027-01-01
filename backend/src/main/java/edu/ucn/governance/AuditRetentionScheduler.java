package edu.ucn.governance;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * Rolling daily purge for audit_logs based on Super Admin's configured retention policy
 * (30 / 90 / 180 / 365 days stored in site_settings.audit_retention_days).
 * Each day, records older than (now - retentionDays) are automatically removed.
 */
@Component
public class AuditRetentionScheduler {

    private static final Logger log = LoggerFactory.getLogger(AuditRetentionScheduler.class);
    private final JdbcClient jdbc;

    public AuditRetentionScheduler(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    @Scheduled(cron = "0 15 3 * * *", zone = "UTC")
    @Transactional
    public void purgeExpiredAuditLogs() {
        int days = readRetentionDays();
        int deleted = purgeOlderThanDays(days);
        if (deleted > 0) {
            log.info("Audit retention purge removed {} row(s) older than {} days.", deleted, days);
        }
    }

    public int readRetentionDays() {
        return jdbc.sql("SELECT setting_value FROM site_settings WHERE setting_key = 'audit_retention_days'")
                .query(String.class)
                .optional()
                .map(s -> {
                    try {
                        int v = Integer.parseInt(s.trim());
                        return (v == 30 || v == 90 || v == 180 || v == 365) ? v : 90;
                    } catch (NumberFormatException ex) {
                        return 90;
                    }
                })
                .orElse(90);
    }

    public int purgeOlderThanDays(int days) {
        int safeDays = (days == 30 || days == 90 || days == 180 || days == 365) ? days : 90;
        return jdbc.sql("""
                DELETE FROM audit_logs
                WHERE occurred_at < (now() - make_interval(days => :days))
                """)
                .param("days", safeDays)
                .update();
    }
}
