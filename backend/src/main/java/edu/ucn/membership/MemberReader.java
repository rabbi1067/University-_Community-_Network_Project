package edu.ucn.membership;

import edu.ucn.platform.web.PageResponse;
import org.springframework.data.domain.Pageable;

import java.util.List;
import java.util.UUID;

/**
 * ISP (Interface Segregation Principle): Read-only contract for reading members.
 * Any consumer that only displays member lists depends on this small interface,
 * not on write/approval methods.
 */
public interface MemberReader {

    PageResponse<MemberDto> listMembers(UUID actorId, UUID associationId, MembershipStatus status, Pageable pageable);

    List<MemberDto> listMyMemberships(UUID actorId);
}
