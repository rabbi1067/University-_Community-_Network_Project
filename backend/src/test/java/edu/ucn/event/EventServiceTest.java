package edu.ucn.event;

import edu.ucn.identity.ScopeAuthorization;
import edu.ucn.platform.audit.AuditLogger;
import edu.ucn.platform.error.ApiException;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.jdbc.core.simple.JdbcClient;

import java.time.Instant;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.verify;

@ExtendWith(MockitoExtension.class)
class EventServiceTest {

    @Mock JdbcClient jdbc;
    @Mock ScopeAuthorization scopeAuth;
    @Mock AuditLogger auditLogger;

    @InjectMocks EventService eventService;

    @Test
    void create_endBeforeStart_throwsBadRequest() {
        UUID actorId = UUID.randomUUID();
        UUID assocId = UUID.randomUUID();
        Instant now = Instant.now();

        assertThatThrownBy(() -> eventService.create(
                actorId, assocId, "Bad Event", "desc", "Campus",
                now.plusSeconds(3600), now, 50, "PUBLIC"
        )).isInstanceOf(ApiException.class).hasMessageContaining("after start time");

        verify(scopeAuth).requirePermission(actorId, "EVENT_MANAGE", assocId);
    }

    @Test
    void create_negativeCapacity_throwsBadRequest() {
        UUID actorId = UUID.randomUUID();
        UUID assocId = UUID.randomUUID();
        Instant now = Instant.now();

        assertThatThrownBy(() -> eventService.create(
                actorId, assocId, "Bad Event", "desc", "Campus",
                now, now.plusSeconds(3600), -5, "PUBLIC"
        )).isInstanceOf(ApiException.class).hasMessageContaining("cannot be negative");
    }
}
