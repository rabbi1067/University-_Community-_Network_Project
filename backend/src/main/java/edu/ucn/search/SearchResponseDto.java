package edu.ucn.search;

import java.util.List;

public record SearchResponseDto(
        String query,
        List<SearchResultDto> results,
        int total
) {}
