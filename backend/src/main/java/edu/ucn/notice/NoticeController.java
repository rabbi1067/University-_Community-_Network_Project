package edu.ucn.notice;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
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

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1")
public class NoticeController {

    private final NoticeService noticeService;

    public NoticeController(NoticeService noticeService) {
        this.noticeService = noticeService;
    }

    public record CreateNoticeRequest(
            UUID associationId,
            @NotBlank @Size(max = 200) String title,
            @NotBlank String body,
            String audience,
            boolean urgent,
            boolean pinned
    ) {}

    public record UpdateNoticeRequest(
            @Size(max = 200) String title,
            String body,
            String audience,
            Boolean urgent,
            Boolean pinned
    ) {}

    @GetMapping("/public/notices")
    public List<NoticeService.NoticeDto> listPublic() {
        return noticeService.listPublic();
    }

    @GetMapping("/notices")
    public List<NoticeService.NoticeDto> listForUser(Authentication auth) {
        return noticeService.listForUser(UUID.fromString(auth.getName()));
    }

    @PostMapping("/notices")
    public ResponseEntity<NoticeService.NoticeDto> create(
            @Valid @RequestBody CreateNoticeRequest req,
            Authentication auth
    ) {
        var created = noticeService.createDraft(
                UUID.fromString(auth.getName()), req.associationId(), req.title(), req.body(),
                req.audience(), req.urgent(), req.pinned()
        );
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @PostMapping("/notices/{id}/publish")
    public ResponseEntity<Void> publish(@PathVariable UUID id, Authentication auth) {
        noticeService.publish(UUID.fromString(auth.getName()), id);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/notices/{id}/archive")
    public ResponseEntity<Void> archive(@PathVariable UUID id, Authentication auth) {
        noticeService.archive(UUID.fromString(auth.getName()), id);
        return ResponseEntity.noContent().build();
    }

    @PatchMapping("/notices/{id}")
    public ResponseEntity<Void> update(@PathVariable UUID id, @Valid @RequestBody UpdateNoticeRequest req, Authentication auth) {
        noticeService.update(UUID.fromString(auth.getName()), id, req.title(), req.body(), req.audience(), req.urgent(), req.pinned());
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/notices/{id}")
    public ResponseEntity<Void> delete(@PathVariable UUID id, Authentication auth) {
        noticeService.delete(UUID.fromString(auth.getName()), id);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/notices/{id}/read")
    public ResponseEntity<Void> markRead(@PathVariable UUID id, Authentication auth) {
        noticeService.markRead(UUID.fromString(auth.getName()), id);
        return ResponseEntity.noContent().build();
    }
}
