package edu.ucn.search;

import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

class SearchServiceTest {

    @Test
    void search_blankOrTooShortQuery_returnsEmptyResults() {
        SearchProvider dummy = (pattern, limit) -> List.of(
                new SearchResultDto("ASSOCIATION", UUID.randomUUID(), "Dhaka", "ACTIVE", "#association/dhaka")
        );
        SearchService service = new SearchService(List.of(dummy));

        assertThat(service.search(null, 10).results()).isEmpty();
        assertThat(service.search(" ", 10).results()).isEmpty();
        assertThat(service.search("a", 10).results()).isEmpty();
    }

    @Test
    void search_combinesMultipleProvidersAndRespectsTotalLimit() {
        SearchProvider p1 = (pattern, limit) -> List.of(
                new SearchResultDto("ASSOCIATION", UUID.randomUUID(), "Dhaka Association", "ACTIVE", "#association/dhaka"),
                new SearchResultDto("ASSOCIATION", UUID.randomUUID(), "Rajshahi Association", "ACTIVE", "#association/rajshahi")
        );
        SearchProvider p2 = (pattern, limit) -> List.of(
                new SearchResultDto("EVENT", UUID.randomUUID(), "Dhaka Meetup", "Campus", "#events/1")
        );
        SearchService service = new SearchService(List.of(p1, p2));

        SearchResponseDto res = service.search("dhaka", 2);

        assertThat(res.query()).isEqualTo("dhaka");
        assertThat(res.total()).isEqualTo(2);
        assertThat(res.results()).hasSize(2);
    }

    @Test
    void search_escapesSqlLikeWildcards() {
        assertThat(SearchService.escapeLike("100%_test\\x")).isEqualTo("100\\%\\_test\\\\x");
    }

    @Test
    void search_truncatesOverlongQueryToMaxLength() {
        SearchProvider capture = (pattern, limit) -> List.of();
        SearchService service = new SearchService(List.of(capture));
        String veryLong = "x".repeat(200);

        SearchResponseDto res = service.search(veryLong, 10);

        assertThat(res.query()).hasSize(80);
    }
}
