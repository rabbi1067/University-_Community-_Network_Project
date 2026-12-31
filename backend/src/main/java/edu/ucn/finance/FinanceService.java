package edu.ucn.finance;

import edu.ucn.identity.ScopeAuthorization;
import edu.ucn.platform.audit.AuditLogger;
import edu.ucn.platform.error.ApiException;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.UUID;

/**
 * Finance module with per-event/campaign tracking, sponsorships & strict maker-checker controls:
 *   - Supports DONATION, SPONSORSHIP, and EXPENSE linked to GENERAL, CAMPAIGN, or EVENT.
 *   - NO self-approval: creator CANNOT approve their own submission.
 *   - Every submit, approve, reject & reversal writes an append-only audit log entry.
 */
@Service
public class FinanceService {

    private static final UUID DEFAULT_SEU_ID = UUID.fromString("00000000-0000-0000-0000-000000000001");

    public record EntryDto(UUID id, UUID associationId, BigDecimal amount, String currency, String status, UUID createdBy) {}
    public record LedgerEntryDto(
            UUID id,
            String kind,
            UUID associationId,
            String associationName,
            String targetType,
            UUID targetId,
            String targetTitle,
            String donorName,
            String paymentMethod,
            String txnId,
            String reference,
            String note,
            BigDecimal amount,
            String status,
            UUID submittedBy,
            String submittedByName,
            String rejectReason,
            OffsetDateTime createdAt
    ) {}

    public record DonationInput(
            UUID associationId,
            String entryKind,
            String targetType,
            UUID targetId,
            String targetTitle,
            String donorName,
            String paymentMethod,
            String txnId,
            BigDecimal amount,
            String receiptReference,
            String note
    ) {}

    private final JdbcClient jdbc;
    private final ScopeAuthorization scopeAuth;
    private final AuditLogger auditLogger;

    public FinanceService(JdbcClient jdbc, ScopeAuthorization scopeAuth, AuditLogger auditLogger) {
        this.jdbc = jdbc;
        this.scopeAuth = scopeAuth;
        this.auditLogger = auditLogger;
    }

    @Transactional(readOnly = true)
    public List<LedgerEntryDto> listLedger(UUID actorId, UUID associationId, String targetType, String status) {
        if (associationId != null) {
            scopeAuth.requirePermission(actorId, "FINANCE_MANAGE", associationId);
        } else {
            scopeAuth.requirePermission(actorId, "FINANCE_MANAGE", null);
        }

        List<LedgerEntryDto> items = new ArrayList<>();

        var donations = jdbc.sql("""
                SELECT d.id, d.entry_kind, d.association_id, COALESCE(a.name, 'Central (All Divisions)') AS assoc_name,
                       d.target_type, d.target_id, d.target_title, d.donor_name, d.payment_method, d.txn_id,
                       d.receipt_reference, d.note, d.amount, d.status, d.created_by,
                       COALESCE(u.display_name, 'Member') AS submitted_by_name, d.reject_reason, d.created_at
                FROM donations d
                LEFT JOIN associations a ON a.id = d.association_id
                LEFT JOIN users u ON u.id = d.created_by
                WHERE (:assocId::uuid IS NULL OR d.association_id = :assocId)
                  AND (:targetType::varchar IS NULL OR d.target_type = :targetType)
                  AND (:status::varchar IS NULL OR d.status = :status)
                ORDER BY d.created_at DESC
                """)
                .param("assocId", associationId)
                .param("targetType", blankToNull(targetType))
                .param("status", blankToNull(status))
                .query((rs, i) -> new LedgerEntryDto(
                        rs.getObject("id", UUID.class),
                        rs.getString("entry_kind"),
                        rs.getObject("association_id", UUID.class),
                        rs.getString("assoc_name"),
                        rs.getString("target_type"),
                        rs.getObject("target_id", UUID.class),
                        rs.getString("target_title"),
                        rs.getString("donor_name"),
                        rs.getString("payment_method"),
                        rs.getString("txn_id"),
                        rs.getString("receipt_reference"),
                        rs.getString("note"),
                        rs.getBigDecimal("amount"),
                        rs.getString("status"),
                        rs.getObject("created_by", UUID.class),
                        rs.getString("submitted_by_name"),
                        rs.getString("reject_reason"),
                        rs.getObject("created_at", OffsetDateTime.class)
                ))
                .list();

        var expenses = jdbc.sql("""
                SELECT e.id, 'EXPENSE' AS entry_kind, e.association_id, COALESCE(a.name, 'Central (All Divisions)') AS assoc_name,
                       e.target_type, e.target_id, e.target_title, NULL AS donor_name, e.payment_method, e.txn_id,
                       e.category AS receipt_reference, e.description AS note, e.amount, e.status, e.created_by,
                       COALESCE(u.display_name, 'Member') AS submitted_by_name, e.reject_reason, e.created_at
                FROM expenses e
                LEFT JOIN associations a ON a.id = e.association_id
                LEFT JOIN users u ON u.id = e.created_by
                WHERE (:assocId::uuid IS NULL OR e.association_id = :assocId)
                  AND (:targetType::varchar IS NULL OR e.target_type = :targetType)
                  AND (:status::varchar IS NULL OR e.status = :status)
                ORDER BY e.created_at DESC
                """)
                .param("assocId", associationId)
                .param("targetType", blankToNull(targetType))
                .param("status", blankToNull(status))
                .query((rs, i) -> new LedgerEntryDto(
                        rs.getObject("id", UUID.class),
                        rs.getString("entry_kind"),
                        rs.getObject("association_id", UUID.class),
                        rs.getString("assoc_name"),
                        rs.getString("target_type"),
                        rs.getObject("target_id", UUID.class),
                        rs.getString("target_title"),
                        rs.getString("donor_name"),
                        rs.getString("payment_method"),
                        rs.getString("txn_id"),
                        rs.getString("receipt_reference"),
                        rs.getString("note"),
                        rs.getBigDecimal("amount"),
                        rs.getString("status"),
                        rs.getObject("created_by", UUID.class),
                        rs.getString("submitted_by_name"),
                        rs.getString("reject_reason"),
                        rs.getObject("created_at", OffsetDateTime.class)
                ))
                .list();

        items.addAll(donations);
        items.addAll(expenses);
        items.sort(Comparator.comparing(LedgerEntryDto::createdAt, Comparator.nullsLast(Comparator.reverseOrder())));
        return items;
    }

    @Transactional
    public EntryDto submitDonation(UUID actorId, DonationInput in) {
        validatePositive(in.amount());
        String kind = "SPONSORSHIP".equalsIgnoreCase(in.entryKind()) ? "SPONSORSHIP" : "DONATION";
        String targetType = in.targetType() == null ? "GENERAL" : in.targetType().toUpperCase();

        UUID id = jdbc.sql("""
                INSERT INTO donations (
                    university_id, association_id, entry_kind, target_type, target_id, target_title,
                    donor_name, payment_method, txn_id, amount, receipt_reference, note, created_by
                ) VALUES (
                    :univId, :assocId, :kind, :targetType, :targetId, :targetTitle,
                    :donorName, :method, :txnId, :amount, :ref, :note, :createdBy
                )
                RETURNING id
                """)
                .param("univId", DEFAULT_SEU_ID)
                .param("assocId", in.associationId())
                .param("kind", kind)
                .param("targetType", targetType)
                .param("targetId", in.targetId())
                .param("targetTitle", in.targetTitle())
                .param("donorName", in.donorName())
                .param("method", in.paymentMethod())
                .param("txnId", in.txnId())
                .param("amount", in.amount())
                .param("ref", in.receiptReference().trim())
                .param("note", in.note())
                .param("createdBy", actorId)
                .query(UUID.class)
                .single();

        auditLogger.log(actorId, DEFAULT_SEU_ID, in.associationId(), kind + "_SUBMITTED", "FINANCE", id,
                in.receiptReference() + (in.targetTitle() != null ? " · " + in.targetTitle() : ""));
        return new EntryDto(id, in.associationId(), in.amount(), "BDT", "SUBMITTED", actorId);
    }

    @Transactional
    public void approveEntry(UUID actorId, UUID id) {
        boolean foundDonation = jdbc.sql("SELECT COUNT(*) FROM donations WHERE id = :id").param("id", id).query(Integer.class).single() > 0;
        if (foundDonation) {
            approveDonation(actorId, id);
        } else {
            approveExpense(actorId, id);
        }
    }

    @Transactional
    public void rejectEntry(UUID actorId, UUID id, String reason) {
        scopeAuth.requirePermission(actorId, "FINANCE_APPROVE", null);
        String cleanReason = reason == null || reason.isBlank() ? "Rejected by reviewer" : reason.trim();
        int u1 = jdbc.sql("UPDATE donations SET status = 'REJECTED', reject_reason = :r WHERE id = :id AND status = 'SUBMITTED'")
                .param("r", cleanReason).param("id", id).update();
        if (u1 == 0) {
            int u2 = jdbc.sql("UPDATE expenses SET status = 'REJECTED', reject_reason = :r WHERE id = :id AND status = 'SUBMITTED'")
                    .param("r", cleanReason).param("id", id).update();
            if (u2 == 0) throw ApiException.notFound("ENTRY_NOT_FOUND", "Submitted finance entry not found.");
        }
        auditLogger.log(actorId, DEFAULT_SEU_ID, null, "FINANCE_REJECTED", "FINANCE", id, cleanReason);
    }

    @Transactional
    public void approveDonation(UUID actorId, UUID donationId) {
        scopeAuth.requirePermission(actorId, "FINANCE_APPROVE", null);
        record Row(UUID createdBy, String status) {}
        Row row = jdbc.sql("SELECT created_by, status FROM donations WHERE id = :id FOR UPDATE")
                .param("id", donationId)
                .query((rs, i) -> new Row(rs.getObject("created_by", UUID.class), rs.getString("status")))
                .optional()
                .orElseThrow(() -> ApiException.notFound("DONATION_NOT_FOUND", "Donation not found."));

        if (actorId.equals(row.createdBy())) {
            throw ApiException.forbidden("SELF_APPROVAL_DENIED", "You cannot approve a donation you submitted.");
        }
        if (!"SUBMITTED".equals(row.status())) {
            throw ApiException.conflict("INVALID_STATE", "Only submitted donations can be approved.");
        }

        jdbc.sql("UPDATE donations SET status = 'APPROVED', approved_by = :actorId, posted_at = now() WHERE id = :id")
                .param("actorId", actorId).param("id", donationId).update();
        auditLogger.log(actorId, DEFAULT_SEU_ID, null, "DONATION_APPROVED", "FINANCE", donationId, null);
    }

    @Transactional
    public EntryDto submitExpense(UUID actorId, UUID associationId, String category, String description, BigDecimal amount,
                                  String targetType, UUID targetId, String targetTitle, String paymentMethod, String txnId) {
        scopeAuth.requirePermission(actorId, "FINANCE_MANAGE", associationId);
        validatePositive(amount);

        UUID id = jdbc.sql("""
                INSERT INTO expenses (
                    university_id, association_id, category, description, amount,
                    target_type, target_id, target_title, payment_method, txn_id, created_by
                ) VALUES (
                    :univId, :assocId, :category, :description, :amount,
                    :targetType, :targetId, :targetTitle, :method, :txnId, :createdBy
                )
                RETURNING id
                """)
                .param("univId", DEFAULT_SEU_ID)
                .param("assocId", associationId)
                .param("category", category.trim())
                .param("description", description.trim())
                .param("amount", amount)
                .param("targetType", targetType == null ? "GENERAL" : targetType.toUpperCase())
                .param("targetId", targetId)
                .param("targetTitle", targetTitle)
                .param("method", paymentMethod)
                .param("txnId", txnId)
                .param("createdBy", actorId)
                .query(UUID.class)
                .single();

        auditLogger.log(actorId, DEFAULT_SEU_ID, associationId, "EXPENSE_SUBMITTED", "FINANCE", id, category);
        return new EntryDto(id, associationId, amount, "BDT", "SUBMITTED", actorId);
    }

    @Transactional
    public void approveExpense(UUID actorId, UUID expenseId) {
        scopeAuth.requirePermission(actorId, "FINANCE_APPROVE", null);
        record Row(UUID createdBy, String status) {}
        Row row = jdbc.sql("SELECT created_by, status FROM expenses WHERE id = :id FOR UPDATE")
                .param("id", expenseId)
                .query((rs, i) -> new Row(rs.getObject("created_by", UUID.class), rs.getString("status")))
                .optional()
                .orElseThrow(() -> ApiException.notFound("EXPENSE_NOT_FOUND", "Expense not found."));

        if (actorId.equals(row.createdBy())) {
            throw ApiException.forbidden("SELF_APPROVAL_DENIED", "You cannot approve an expense you submitted.");
        }
        if (!"SUBMITTED".equals(row.status())) {
            throw ApiException.conflict("INVALID_STATE", "Only submitted expenses can be approved.");
        }

        jdbc.sql("UPDATE expenses SET status = 'APPROVED', approved_by = :actorId, posted_at = now() WHERE id = :id")
                .param("actorId", actorId).param("id", expenseId).update();
        auditLogger.log(actorId, DEFAULT_SEU_ID, null, "EXPENSE_APPROVED", "FINANCE", expenseId, null);
    }

    @Transactional
    public UUID reverseEntry(UUID actorId, UUID donationId, UUID expenseId, BigDecimal amount, String reason) {
        scopeAuth.requirePermission(actorId, "FINANCE_APPROVE", null);
        validatePositive(amount);
        if ((donationId != null) == (expenseId != null)) {
            throw ApiException.badRequest("INVALID_TARGET", "Provide exactly one of donationId or expenseId.");
        }
        if (reason == null || reason.isBlank()) {
            throw ApiException.badRequest("REASON_REQUIRED", "A reason is required for financial reversals.");
        }

        UUID revId = jdbc.sql("""
                INSERT INTO financial_reversals (donation_id, expense_id, amount, reason, approved_by)
                VALUES (:donationId, :expenseId, :amount, :reason, :approvedBy)
                RETURNING id
                """)
                .param("donationId", donationId)
                .param("expenseId", expenseId)
                .param("amount", amount)
                .param("reason", reason.trim())
                .param("approvedBy", actorId)
                .query(UUID.class)
                .single();

        auditLogger.log(actorId, DEFAULT_SEU_ID, null, "FINANCIAL_REVERSAL", "FINANCE", revId, reason.trim());
        return revId;
    }

    private void validatePositive(BigDecimal amount) {
        if (amount == null || amount.compareTo(BigDecimal.ZERO) <= 0) {
            throw ApiException.badRequest("INVALID_AMOUNT", "Amount must be greater than zero.");
        }
    }

    private String blankToNull(String s) {
        return (s == null || s.isBlank() || "ALL".equalsIgnoreCase(s)) ? null : s.trim();
    }
}
