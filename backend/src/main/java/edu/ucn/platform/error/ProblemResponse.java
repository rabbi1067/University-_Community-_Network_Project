package edu.ucn.platform.error;

import java.util.List;

/**
 * RFC 9457 Problem Details error response returned by all API errors.
 */
public record ProblemResponse(
        String type,
        String title,
        int status,
        String code,
        String detail,
        String requestId,
        List<FieldErrorItem> fieldErrors
) {
    public record FieldErrorItem(String field, String message) {}
}
