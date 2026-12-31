package edu.ucn.search;

import java.util.UUID;

/**
 * Safe public live-search result DTO.
 * Never exposes emails, phone numbers, internal notes, or private case data.
 */
public record SearchResultDto(
        String type,
        UUID id,
        String title,
        String subtitle,
        String href
) {}
