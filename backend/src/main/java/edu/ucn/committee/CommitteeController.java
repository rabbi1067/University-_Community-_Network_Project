package edu.ucn.committee;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/associations/{associationId}/committee")
public class CommitteeController {

    private final CommitteeService committeeService;

    public CommitteeController(CommitteeService committeeService) {
        this.committeeService = committeeService;
    }

    public record CreateTermRequest(@NotBlank @Size(max = 160) String title, @NotNull LocalDate startsOn, @NotNull LocalDate endsOn) {}
    public record CreateAppointmentRequest(@NotNull UUID userId, @NotBlank @Size(max = 120) String positionLabel, boolean publicConsent) {}
    public record UpsertMemberRequest(
            @NotBlank @Size(max = 120) String position,
            @NotBlank @Size(max = 120) String fullName,
            @Size(max = 120) String department,
            @Size(max = 80) String district,
            @Size(max = 40) String phone,
            @Size(max = 40) String whatsapp,
            @Size(max = 160) String email,
            @Size(max = 280) String facebookUrl,
            @Size(max = 280) String linkedinUrl,
            @Size(max = 600) String bio,
            String photoUrl
    ) {}

    @GetMapping("/terms")
    public List<CommitteeService.CommitteeTermDto> listTerms(@PathVariable UUID associationId) {
        return committeeService.listTerms(associationId);
    }

    @GetMapping("/members")
    public List<CommitteeService.CommitteeMemberDto> listMembers(@PathVariable UUID associationId) {
        return committeeService.listMembers(associationId);
    }

    @PostMapping("/members")
    public ResponseEntity<CommitteeService.CommitteeMemberDto> addMember(
            @PathVariable UUID associationId,
            @Valid @RequestBody UpsertMemberRequest req,
            Authentication auth
    ) {
        var created = committeeService.addMember(
                UUID.fromString(auth.getName()),
                associationId,
                new CommitteeService.MemberUpsertInput(
                        req.position(), req.fullName(), req.department(), req.district(),
                        req.phone(), req.whatsapp(), req.email(), req.facebookUrl(), req.linkedinUrl(),
                        req.bio(), req.photoUrl()
                )
        );
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @PatchMapping("/members/{memberId}")
    public CommitteeService.CommitteeMemberDto updateMember(
            @PathVariable UUID associationId,
            @PathVariable UUID memberId,
            @Valid @RequestBody UpsertMemberRequest req,
            Authentication auth
    ) {
        return committeeService.updateMember(
                UUID.fromString(auth.getName()),
                associationId,
                memberId,
                new CommitteeService.MemberUpsertInput(
                        req.position(), req.fullName(), req.department(), req.district(),
                        req.phone(), req.whatsapp(), req.email(), req.facebookUrl(), req.linkedinUrl(),
                        req.bio(), req.photoUrl()
                )
        );
    }

    @DeleteMapping("/members/{memberId}")
    public ResponseEntity<Void> deleteMember(
            @PathVariable UUID associationId,
            @PathVariable UUID memberId,
            Authentication auth
    ) {
        committeeService.deleteMember(UUID.fromString(auth.getName()), associationId, memberId);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/terms")
    public ResponseEntity<CommitteeService.CommitteeTermDto> createTerm(
            @PathVariable UUID associationId,
            @Valid @RequestBody CreateTermRequest req,
            Authentication auth
    ) {
        var created = committeeService.createTerm(UUID.fromString(auth.getName()), associationId, req.title(), req.startsOn(), req.endsOn());
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @PostMapping("/terms/{termId}/appointments")
    public ResponseEntity<CommitteeService.CommitteeAppointmentDto> addAppointment(
            @PathVariable UUID associationId,
            @PathVariable UUID termId,
            @Valid @RequestBody CreateAppointmentRequest req,
            Authentication auth
    ) {
        var created = committeeService.addAppointment(
                UUID.fromString(auth.getName()), associationId, termId, req.userId(), req.positionLabel(), req.publicConsent()
        );
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @PostMapping("/appointments/{appointmentId}/end")
    public ResponseEntity<Void> endAppointment(
            @PathVariable UUID associationId,
            @PathVariable UUID appointmentId,
            Authentication auth
    ) {
        committeeService.endAppointment(UUID.fromString(auth.getName()), associationId, appointmentId);
        return ResponseEntity.noContent().build();
    }
}
