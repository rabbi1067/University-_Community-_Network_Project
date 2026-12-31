package edu.ucn.membership;

import edu.ucn.platform.web.PageResponse;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Size;
import org.springframework.data.domain.PageRequest;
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

import java.util.List;
import java.util.UUID;

/**
 * SRP: HTTP transport layer only for the shared "Members" sidebar module.
 * Matches frontend module: js/modules/members.js
 *
 * Notice DIP + ISP: Controller injects narrow MemberReader and MembershipWriter interfaces.
 */
@RestController
@RequestMapping("/api/v1")
public class MemberController {

    private final MemberReader memberReader;
    private final MembershipWriter membershipWriter;

    public MemberController(MemberReader memberReader, MembershipWriter membershipWriter) {
        this.memberReader = memberReader;
        this.membershipWriter = membershipWriter;
    }

    public record ApplyRequest(boolean primary) {}

    public record DecisionRequest(@Size(max = 500) String reason) {}

    @GetMapping("/associations/{associationId}/members")
    public PageResponse<MemberDto> listMembers(
            @PathVariable UUID associationId,
            @RequestParam(required = false) MembershipStatus status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            Authentication auth
    ) {
        int safeSize = Math.min(Math.max(size, 1), 100);
        int safePage = Math.max(page, 0);
        return memberReader.listMembers(
                currentUserId(auth),
                associationId,
                status,
                PageRequest.of(safePage, safeSize)
        );
    }

    @GetMapping("/me/memberships")
    public List<MemberDto> myMemberships(Authentication auth) {
        return memberReader.listMyMemberships(currentUserId(auth));
    }

    @PostMapping("/associations/{associationId}/memberships")
    public ResponseEntity<MemberDto> apply(
            @PathVariable UUID associationId,
            @Valid @RequestBody(required = false) ApplyRequest request,
            Authentication auth
    ) {
        boolean isPrimary = request == null || request.primary();
        MemberDto created = membershipWriter.apply(currentUserId(auth), associationId, isPrimary);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @PostMapping("/memberships/{id}/approve")
    public MemberDto approve(
            @PathVariable UUID id,
            @Valid @RequestBody(required = false) DecisionRequest request,
            Authentication auth
    ) {
        String reason = request != null ? request.reason() : null;
        return membershipWriter.approve(currentUserId(auth), id, reason);
    }

    @PostMapping("/memberships/{id}/reject")
    public MemberDto reject(
            @PathVariable UUID id,
            @Valid @RequestBody DecisionRequest request,
            Authentication auth
    ) {
        return membershipWriter.reject(currentUserId(auth), id, request.reason());
    }

    private UUID currentUserId(Authentication auth) {
        return UUID.fromString(auth.getName());
    }
}
