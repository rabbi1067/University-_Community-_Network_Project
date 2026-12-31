package edu.ucn.committee;

import edu.ucn.identity.ScopeAuthorization;
import edu.ucn.platform.audit.AuditLogger;
import edu.ucn.platform.error.ApiException;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.jdbc.core.simple.JdbcClient;

import java.time.LocalDate;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.verify;

@ExtendWith(MockitoExtension.class)
class CommitteeServiceTest {

    @Mock JdbcClient jdbc;
    @Mock ScopeAuthorization scopeAuth;
    @Mock AuditLogger auditLogger;

    @InjectMocks CommitteeService service;

    @Test
    void createTerm_endBeforeStart_throwsBadRequestAfterScopeCheck() {
        UUID actorId = UUID.randomUUID();
        UUID assocId = UUID.randomUUID();

        assertThatThrownBy(() -> service.createTerm(
                actorId, assocId, "2026 Committee",
                LocalDate.of(2026, 6, 1), LocalDate.of(2026, 5, 1)
        )).isInstanceOf(ApiException.class).hasMessageContaining("after start date");

        verify(scopeAuth).requirePermission(actorId, "COMMITTEE_MANAGE", assocId);
    }
}
