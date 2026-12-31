package edu.ucn.event;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1")
public class EventController {

    private final EventService eventService;

    public EventController(EventService eventService) {
        this.eventService = eventService;
    }

    public record CreateEventRequest(
            UUID associationId,
            @NotBlank @Size(max = 200) String title,
            @NotBlank String description,
            @NotBlank @Size(max = 200) String venue,
            @NotNull Instant startsAt,
            @NotNull Instant endsAt,
            @Min(0) int capacity,
            String audience
    ) {}

    @GetMapping("/public/events")
    public List<EventService.EventDto> listPublic() {
        return eventService.listPublic();
    }

    @PostMapping("/events")
    public ResponseEntity<EventService.EventDto> create(@Valid @RequestBody CreateEventRequest req, Authentication auth) {
        var created = eventService.create(
                UUID.fromString(auth.getName()), req.associationId(), req.title(), req.description(),
                req.venue(), req.startsAt(), req.endsAt(), req.capacity(), req.audience()
        );
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @PostMapping("/events/{id}/publish")
    public ResponseEntity<Void> publish(@PathVariable UUID id, Authentication auth) {
        eventService.publish(UUID.fromString(auth.getName()), id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/me/event-registrations")
    public List<EventService.RegistrationDto> myRegistrations(Authentication auth) {
        return eventService.listMyRegistrations(UUID.fromString(auth.getName()));
    }

    @PostMapping("/events/{id}/registrations")
    public ResponseEntity<EventService.RegistrationDto> register(@PathVariable UUID id, Authentication auth) {
        return ResponseEntity.status(HttpStatus.CREATED).body(eventService.register(UUID.fromString(auth.getName()), id));
    }

    @DeleteMapping("/events/{id}/registrations/me")
    public ResponseEntity<Void> cancel(@PathVariable UUID id, Authentication auth) {
        eventService.cancelMyRegistration(UUID.fromString(auth.getName()), id);
        return ResponseEntity.noContent().build();
    }
}
