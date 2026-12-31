package edu.ucn.finance;

import edu.ucn.identity.ScopeAuthorization;
import edu.ucn.platform.audit.AuditLogger;
import edu.ucn.platform.error.ApiException;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.jdbc.core.simple.JdbcClient;

import java.math.BigDecimal;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThatThrownBy;

@ExtendWith(MockitoExtension.class)
class FinanceServiceTest {

    @Mock JdbcClient jdbc;
    @Mock ScopeAuthorization scopeAuth;
    @Mock AuditLogger auditLogger;

    @InjectMocks FinanceService financeService;

    @Test
    void submitDonation_zeroOrNegativeAmount_throwsBadRequest() {
        var input = new FinanceService.DonationInput(
                UUID.randomUUID(), "DONATION", "GENERAL", null, "Relief", "Donor", "BKASH", "TXN-1", BigDecimal.ZERO, "RCP-1", null
        );
        assertThatThrownBy(() -> financeService.submitDonation(
                UUID.randomUUID(), input
        )).isInstanceOf(ApiException.class).hasMessageContaining("greater than zero");
    }

    @Test
    void reverseEntry_bothTargetsProvided_throwsBadRequest() {
        assertThatThrownBy(() -> financeService.reverseEntry(
                UUID.randomUUID(), UUID.randomUUID(), UUID.randomUUID(), new BigDecimal("100"), "fix"
        )).isInstanceOf(ApiException.class).hasMessageContaining("exactly one");
    }

    @Test
    void reverseEntry_blankReason_throwsBadRequest() {
        assertThatThrownBy(() -> financeService.reverseEntry(
                UUID.randomUUID(), UUID.randomUUID(), null, new BigDecimal("100"), "  "
        )).isInstanceOf(ApiException.class).hasMessageContaining("reason is required");
    }
}
