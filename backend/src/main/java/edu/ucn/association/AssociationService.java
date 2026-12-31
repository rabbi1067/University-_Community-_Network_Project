package edu.ucn.association;

import edu.ucn.platform.error.ApiException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

/**
 * SRP: Business logic for browsing and validating associations.
 * Shared across all 8 divisions (no separate service per division).
 */
@Service
@Transactional(readOnly = true)
public class AssociationService {

    private final AssociationRepository associationRepository;

    public AssociationService(AssociationRepository associationRepository) {
        this.associationRepository = associationRepository;
    }

    public List<AssociationDto> listPublic(boolean activeOnly) {
        List<Association> rows = activeOnly
                ? associationRepository.findByStatusOrderByNameAsc(AssociationStatus.ACTIVE)
                : associationRepository.findAllByOrderByNameAsc();
        return rows.stream().map(AssociationDto::from).toList();
    }

    public AssociationDto getBySlug(String slug) {
        Association association = associationRepository.findBySlug(slug.trim().toLowerCase())
                .orElseThrow(() -> ApiException.notFound("ASSOCIATION_NOT_FOUND", "Association not found."));
        return AssociationDto.from(association);
    }
}
