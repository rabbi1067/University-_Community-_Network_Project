package edu.ucn.studentservices;

import edu.ucn.alumni.AlumniController;
import edu.ucn.career.CareerController;
import edu.ucn.community.CommunityController;
import edu.ucn.governance.AuditRetentionScheduler;
import edu.ucn.governance.GovernanceController;
import edu.ucn.housing.HousingController;
import edu.ucn.identity.ScopeAuthorization;
import edu.ucn.lostfound.LostFoundController;
import edu.ucn.mentorship.MentorshipController;
import edu.ucn.platform.audit.AuditLogger;
import edu.ucn.platform.error.ApiException;
import org.junit.jupiter.api.Test;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.mock;

/**
 * Security & validation tests for Governance, Community, and F31-F36 student services.
 */
class StudentServicesAndGovernanceTest {

    private final JdbcClient jdbc = mock(JdbcClient.class);
    private final ScopeAuthorization scopeAuth = mock(ScopeAuthorization.class);
    private final AuditLogger auditLogger = mock(AuditLogger.class);

    private UsernamePasswordAuthenticationToken auth(UUID userId) {
        return new UsernamePasswordAuthenticationToken(userId.toString(), null, List.of());
    }

    @Test
    void career_rejectsJavascriptUrl() {
        CareerController controller = new CareerController(jdbc, scopeAuth, auditLogger);
        var req = new CareerController.CreateCareerRequest(
                "Intern", "Acme", "INTERNSHIP", "desc", "Dhaka", "Java", "15000", true, null, "javascript:alert(1)", LocalDate.now().plusDays(10)
        );
        assertThatThrownBy(() -> controller.create(req, auth(UUID.randomUUID())))
                .isInstanceOf(ApiException.class)
                .hasMessageContaining("HTTPS");
    }

    @Test
    void mentorship_blocksSelfRequest() {
        MentorshipController controller = new MentorshipController(jdbc);
        UUID userId = UUID.randomUUID();
        var req = new MentorshipController.CreateRequest(userId, "Java", "help");
        assertThatThrownBy(() -> controller.requestMentor(req, auth(userId)))
                .isInstanceOf(ApiException.class)
                .hasMessageContaining("yourself");
    }

    @Test
    void housing_rejectsNegativeRent() {
        HousingController controller = new HousingController(jdbc, scopeAuth, auditLogger);
        var req = new HousingController.CreateHousingRequest(
                "Banani", null, null, null, "MESS", "Room", new BigDecimal("-500"), null, 1, "ANY", LocalDate.now(), "WiFi", null, null, null, "Owner", "01711223344", null, "owner@seu.edu.bd"
        );
        assertThatThrownBy(() -> controller.create(req, auth(UUID.randomUUID())))
                .isInstanceOf(ApiException.class)
                .hasMessageContaining("negative");
    }

    @Test
    void lostFound_rejectsInvalidKind() {
        LostFoundController controller = new LostFoundController(jdbc, scopeAuth, auditLogger);
        var req = new LostFoundController.CreateLostFoundRequest(
                "STOLEN", "ID", "Card", "desc", "Campus", null, "Student", "01711223344", null, "student@seu.edu.bd", null
        );
        assertThatThrownBy(() -> controller.create(req, auth(UUID.randomUUID())))
                .isInstanceOf(ApiException.class)
                .hasMessageContaining("LOST or FOUND");
    }

    @Test
    void alumni_blocksSelfConnection() {
        AlumniController controller = new AlumniController(jdbc, scopeAuth, auditLogger);
        UUID userId = UUID.randomUUID();
        var req = new AlumniController.ConnectRequest(userId);
        assertThatThrownBy(() -> controller.connect(req, auth(userId)))
                .isInstanceOf(ApiException.class)
                .hasMessageContaining("yourself");
    }

    @Test
    void community_reportRequiresExactlyOneTarget() {
        CommunityController controller = new CommunityController(jdbc, scopeAuth, auditLogger);
        var both = new CommunityController.ReportRequest(UUID.randomUUID(), UUID.randomUUID(), "spam");
        var neither = new CommunityController.ReportRequest(null, null, "spam");

        assertThatThrownBy(() -> controller.report(both, auth(UUID.randomUUID())))
                .isInstanceOf(ApiException.class).hasMessageContaining("exactly one");
        assertThatThrownBy(() -> controller.report(neither, auth(UUID.randomUUID())))
                .isInstanceOf(ApiException.class).hasMessageContaining("exactly one");
    }

    @Test
    void governance_blocksSelfRoleEscalation() {
        GovernanceController controller = new GovernanceController(jdbc, scopeAuth, auditLogger, mock(AuditRetentionScheduler.class));
        UUID adminId = UUID.randomUUID();
        var req = new GovernanceController.GrantRoleRequest(adminId, "SUPER_ADMIN", null);
        assertThatThrownBy(() -> controller.grantRole(req, auth(adminId)))
                .isInstanceOf(ApiException.class)
                .hasMessageContaining("cannot modify your own role");
    }
}
