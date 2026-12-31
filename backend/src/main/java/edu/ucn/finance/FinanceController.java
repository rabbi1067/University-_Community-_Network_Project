package edu.ucn.finance;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/finance")
public class FinanceController {

    private final FinanceService financeService;

    public FinanceController(FinanceService financeService) {
        this.financeService = financeService;
    }

    public record DonationRequest(
            UUID associationId,
            String entryKind,
            String targetType,
            UUID targetId,
            String targetTitle,
            String donorName,
            String paymentMethod,
            String txnId,
            @NotNull BigDecimal amount,
            @NotBlank @Size(max = 96) String receiptReference,
            String note
    ) {}

    public record ExpenseRequest(
            UUID associationId,
            String category,
            String description,
            String note,
            String targetType,
            UUID targetId,
            String targetTitle,
            String paymentMethod,
            String txnId,
            @NotNull BigDecimal amount
    ) {}

    public record RejectRequest(String reason) {}
    public record ReversalRequest(UUID donationId, UUID expenseId, @NotNull BigDecimal amount, @NotBlank @Size(max = 500) String reason) {}

    @GetMapping("/ledger")
    public List<FinanceService.LedgerEntryDto> ledger(
            @RequestParam(required = false) UUID associationId,
            @RequestParam(required = false) String targetType,
            @RequestParam(required = false) String status,
            Authentication auth
    ) {
        return financeService.listLedger(UUID.fromString(auth.getName()), associationId, targetType, status);
    }

    @PostMapping("/donations")
    public ResponseEntity<FinanceService.EntryDto> submitDonation(@Valid @RequestBody DonationRequest req, Authentication auth) {
        return ResponseEntity.status(HttpStatus.CREATED).body(
                financeService.submitDonation(UUID.fromString(auth.getName()), new FinanceService.DonationInput(
                        req.associationId(), "DONATION", req.targetType(), req.targetId(), req.targetTitle(),
                        req.donorName(), req.paymentMethod(), req.txnId(), req.amount(), req.receiptReference(), req.note()
                ))
        );
    }

    @PostMapping("/sponsorships")
    public ResponseEntity<FinanceService.EntryDto> submitSponsorship(@Valid @RequestBody DonationRequest req, Authentication auth) {
        return ResponseEntity.status(HttpStatus.CREATED).body(
                financeService.submitDonation(UUID.fromString(auth.getName()), new FinanceService.DonationInput(
                        req.associationId(), "SPONSORSHIP", req.targetType(), req.targetId(), req.targetTitle(),
                        req.donorName(), req.paymentMethod(), req.txnId(), req.amount(), req.receiptReference(), req.note()
                ))
        );
    }

    @PostMapping("/{id}/approve")
    public ResponseEntity<Void> approveEntry(@PathVariable UUID id, Authentication auth) {
        financeService.approveEntry(UUID.fromString(auth.getName()), id);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/{id}/reject")
    public ResponseEntity<Void> rejectEntry(@PathVariable UUID id, @Valid @RequestBody(required = false) RejectRequest req, Authentication auth) {
        financeService.rejectEntry(UUID.fromString(auth.getName()), id, req != null ? req.reason() : null);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/donations/{id}/approve")
    public ResponseEntity<Void> approveDonation(@PathVariable UUID id, Authentication auth) {
        financeService.approveDonation(UUID.fromString(auth.getName()), id);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/expenses")
    public ResponseEntity<FinanceService.EntryDto> submitExpense(@Valid @RequestBody ExpenseRequest req, Authentication auth) {
        String cat = req.category() != null && !req.category().isBlank() ? req.category() : "GENERAL";
        String desc = req.description() != null && !req.description().isBlank() ? req.description() : (req.note() != null ? req.note() : "Expense");
        return ResponseEntity.status(HttpStatus.CREATED).body(
                financeService.submitExpense(
                        UUID.fromString(auth.getName()), req.associationId(), cat, desc, req.amount(),
                        req.targetType(), req.targetId(), req.targetTitle(), req.paymentMethod(), req.txnId()
                )
        );
    }

    @PostMapping("/expenses/{id}/approve")
    public ResponseEntity<Void> approveExpense(@PathVariable UUID id, Authentication auth) {
        financeService.approveExpense(UUID.fromString(auth.getName()), id);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/reversals")
    public ResponseEntity<UUID> reverse(@Valid @RequestBody ReversalRequest req, Authentication auth) {
        return ResponseEntity.status(HttpStatus.CREATED).body(
                financeService.reverseEntry(UUID.fromString(auth.getName()), req.donationId(), req.expenseId(), req.amount(), req.reason())
        );
    }
}
