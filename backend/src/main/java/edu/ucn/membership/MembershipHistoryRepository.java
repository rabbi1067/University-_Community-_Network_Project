package edu.ucn.membership;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.UUID;

public interface MembershipHistoryRepository extends JpaRepository<MembershipHistory, UUID> {}
