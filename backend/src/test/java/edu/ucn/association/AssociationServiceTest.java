package edu.ucn.association;

import edu.ucn.platform.error.ApiException;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AssociationServiceTest {

    @Mock AssociationRepository associationRepository;
    @InjectMocks AssociationService associationService;

    @Test
    void listPublic_allAssociations_callsFindAllOrdered() {
        Association dhaka = stubAssociation("dhaka", "Dhaka Association", AssociationStatus.ACTIVE);
        Association sylhet = stubAssociation("sylhet", "Sylhet Association", AssociationStatus.ONBOARDING);
        when(associationRepository.findAllByOrderByNameAsc()).thenReturn(List.of(dhaka, sylhet));

        List<AssociationDto> result = associationService.listPublic(false);

        assertThat(result).hasSize(2);
        assertThat(result.get(0).joinable()).isTrue();
        assertThat(result.get(1).joinable()).isFalse();
        verify(associationRepository).findAllByOrderByNameAsc();
    }

    @Test
    void listPublic_activeOnly_filtersByActiveStatus() {
        Association dhaka = stubAssociation("dhaka", "Dhaka Association", AssociationStatus.ACTIVE);
        when(associationRepository.findByStatusOrderByNameAsc(AssociationStatus.ACTIVE)).thenReturn(List.of(dhaka));

        List<AssociationDto> result = associationService.listPublic(true);

        assertThat(result).hasSize(1);
        assertThat(result.get(0).slug()).isEqualTo("dhaka");
        verify(associationRepository).findByStatusOrderByNameAsc(AssociationStatus.ACTIVE);
    }

    @Test
    void getBySlug_normalizesInputAndReturnsDto() {
        Association rajshahi = stubAssociation("rajshahi", "Rajshahi Association", AssociationStatus.ACTIVE);
        when(associationRepository.findBySlug("rajshahi")).thenReturn(Optional.of(rajshahi));

        AssociationDto result = associationService.getBySlug("  Rajshahi  ");

        assertThat(result.name()).isEqualTo("Rajshahi Association");
        verify(associationRepository).findBySlug("rajshahi");
    }

    @Test
    void getBySlug_missing_throwsNotFound() {
        when(associationRepository.findBySlug("unknown")).thenReturn(Optional.empty());

        assertThatThrownBy(() -> associationService.getBySlug("unknown"))
                .isInstanceOf(ApiException.class)
                .hasMessageContaining("Association not found");
    }

    private Association stubAssociation(String slug, String name, AssociationStatus status) {
        Association a = mock(Association.class);
        when(a.getId()).thenReturn(UUID.randomUUID());
        when(a.getSlug()).thenReturn(slug);
        when(a.getName()).thenReturn(name);
        when(a.getLevel()).thenReturn("DIVISION");
        when(a.getStatus()).thenReturn(status);
        when(a.isActive()).thenReturn(status == AssociationStatus.ACTIVE);
        when(a.isMembershipOpen()).thenReturn(true);
        when(a.isJoinable()).thenReturn(status == AssociationStatus.ACTIVE);
        return a;
    }
}
