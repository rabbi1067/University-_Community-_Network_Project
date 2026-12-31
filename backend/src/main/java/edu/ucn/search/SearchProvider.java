package edu.ucn.search;

import java.util.List;

/**
 * OCP + DIP Contract:
 * To make a new feature searchable in live search, add a new SearchProvider bean.
 * SearchService automatically discovers all providers — zero changes to SearchService!
 */
public interface SearchProvider {

    /**
     * @param escapedLikePattern already-escaped lowercase LIKE pattern (e.g. "%dhaka%")
     * @param limit max items to return from this provider
     */
    List<SearchResultDto> search(String escapedLikePattern, int limit);
}
