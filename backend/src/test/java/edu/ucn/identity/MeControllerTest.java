package edu.ucn.identity;

import edu.ucn.platform.error.ApiException;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;

import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class MeControllerTest {

    @Mock UserRepository userRepository;
    @Mock StudentProfileRepository profileRepository;
    @Mock JdbcScopeAuthorization scopeAuth;

    @InjectMocks MeController meController;

    @Test
    void me_suspendedUser_invalidatesSessionAndThrows401() {
        UUID userId = UUID.randomUUID();
        User suspended = new User("bad@seu.edu.bd", "hash");
        suspended.changeStatus("SUSPENDED");
        when(userRepository.findById(userId)).thenReturn(Optional.of(suspended));

        MockHttpServletRequest req = new MockHttpServletRequest();
        MockHttpSession session = new MockHttpSession();
        req.setSession(session);

        var auth = new UsernamePasswordAuthenticationToken(userId.toString(), null, List.of());

        assertThatThrownBy(() -> meController.me(auth, req))
                .isInstanceOf(ApiException.class)
                .satisfies(ex -> assertThat(((ApiException) ex).getStatus()).isEqualTo(HttpStatus.UNAUTHORIZED));
        assertThat(session.isInvalid()).isTrue();
    }

    @Test
    void me_activeUser_returnsCapabilitiesAndVerificationStatus() {
        UUID userId = UUID.randomUUID();
        User active = mock(User.class);
        when(active.getId()).thenReturn(userId);
        when(active.getNormalizedEmail()).thenReturn("ok@seu.edu.bd");
        when(active.isActive()).thenReturn(true);

        StudentProfile profile = new StudentProfile(userId, UUID.randomUUID(), "20230001", "Tariq");
        profile.approveVerification(UUID.randomUUID(), "ok");

        when(userRepository.findById(userId)).thenReturn(Optional.of(active));
        when(profileRepository.findByUserId(userId)).thenReturn(Optional.of(profile));
        when(scopeAuth.findRoles(userId)).thenReturn(Set.of("ASSOCIATION_ADMIN"));
        when(scopeAuth.findPermissions(userId)).thenReturn(Set.of("MEMBERS_READ", "MEMBERS_DECIDE"));
        when(scopeAuth.findScopedAssociations(userId)).thenReturn(List.of(
                new MeResponse.ScopedAssociation(UUID.randomUUID(), "rajshahi", "Rajshahi Association", "ASSOCIATION_ADMIN")
        ));

        var auth = new UsernamePasswordAuthenticationToken(userId.toString(), null, List.of());
        MeResponse res = meController.me(auth, new MockHttpServletRequest());

        assertThat(res.displayName()).isEqualTo("Tariq");
        assertThat(res.verificationStatus()).isEqualTo("VERIFIED");
        assertThat(res.roles()).contains("ASSOCIATION_ADMIN");
        assertThat(res.associations()).hasSize(1);
    }
}
