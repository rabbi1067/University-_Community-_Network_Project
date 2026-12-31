package edu.ucn.membership;

import java.util.UUID;

/**
 * ISP (Interface Segregation Principle): Command contract for changing membership state.
 */
public interface MembershipWriter {

    MemberDto apply(UUID actorId, UUID associationId, boolean primary);

    MemberDto approve(UUID actorId, UUID membershipId, String reason);

    MemberDto reject(UUID actorId, UUID membershipId, String reason);
}
