package edu.ucn.search;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;

/**
 * SRP + OCP + DIP: Coordinates all registered {@link SearchProvider} implementations.
 * Sanitizes query text, escapes LIKE wildcards, and caps result sizes.
 */
@Service
public class SearchService {

    private static final int MIN_QUERY_LENGTH = 2;
    private static final int MAX_QUERY_LENGTH = 80;
    private static final int DEFAULT_LIMIT = 10;
    private static final int MAX_TOTAL_LIMIT = 50;

    private final List<SearchProvider> providers;

    public SearchService(List<SearchProvider> providers) {
        this.providers = providers;
    }

    @Transactional(readOnly = true)
    public SearchResponseDto search(String rawQuery, int requestedLimit) {
        if (rawQuery == null) {
            return new SearchResponseDto("", List.of(), 0);
        }
        String trimmed = rawQuery.trim();
        if (trimmed.length() < MIN_QUERY_LENGTH) {
            return new SearchResponseDto(trimmed, List.of(), 0);
        }
        if (trimmed.length() > MAX_QUERY_LENGTH) {
            trimmed = trimmed.substring(0, MAX_QUERY_LENGTH);
        }

        int totalLimit = requestedLimit <= 0 ? DEFAULT_LIMIT : Math.min(requestedLimit, MAX_TOTAL_LIMIT);
        int perProviderLimit = Math.max(2, Math.min(totalLimit, 10));
        String escapedPattern = "%" + escapeLike(trimmed.toLowerCase()) + "%";

        List<SearchResultDto> combined = new ArrayList<>();
        for (SearchProvider provider : providers) {
            if (combined.size() >= totalLimit) {
                break;
            }
            int remaining = totalLimit - combined.size();
            List<SearchResultDto> hits = provider.search(escapedPattern, Math.min(perProviderLimit, remaining));
            combined.addAll(hits);
        }

        return new SearchResponseDto(trimmed, combined, combined.size());
    }

    /** Escapes SQL LIKE wildcards (%, _, \) so user input is matched literally. */
    static String escapeLike(String input) {
        return input
                .replace("\\", "\\\\")
                .replace("%", "\\%")
                .replace("_", "\\_");
    }
}
