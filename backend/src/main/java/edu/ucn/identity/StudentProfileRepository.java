package edu.ucn.identity;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;
import java.util.UUID;

public interface StudentProfileRepository extends JpaRepository<StudentProfile, UUID> {

    Optional<StudentProfile> findByUserId(UUID userId);

    boolean existsByUniversityIdAndStudentNumber(UUID universityId, String studentNumber);

    boolean existsByPhone(String phone);

    Page<StudentProfile> findByVerificationStatusOrderByCreatedAtDesc(String verificationStatus, Pageable pageable);
}
