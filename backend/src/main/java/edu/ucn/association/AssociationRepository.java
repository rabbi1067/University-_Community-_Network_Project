package edu.ucn.association;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface AssociationRepository extends JpaRepository<Association, UUID> {

    List<Association> findAllByOrderByNameAsc();

    List<Association> findByStatusOrderByNameAsc(AssociationStatus status);

    Optional<Association> findBySlug(String slug);
}
