package edu.ucn.platform.media;

import edu.ucn.platform.error.ApiException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Duration;
import java.time.Instant;
import java.util.HexFormat;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

/**
 * Authenticated, server-signed image upload endpoint.
 * Uploads optimized images to Cloudinary (secrets never reach the browser) and returns a fast CDN URL
 * to store in Supabase PostgreSQL (path/URL only — keeps DB small & millisecond-fast).
 */
@RestController
@RequestMapping("/api/v1/media")
public class MediaUploadController {

    private static final long MAX_BYTES = 5L * 1024 * 1024;
    private static final Set<String> ALLOWED_FOLDERS = Set.of(
            "general", "profiles", "associations", "events", "campaigns",
            "blog", "careers", "lost-found", "research", "notices", "alumni"
    );
    private static final HttpClient HTTP = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(8))
            .build();

    private final String cloudName;
    private final String apiKey;
    private final String apiSecret;

    public MediaUploadController(
            @Value("${ucn.cloudinary.cloud-name:}") String cloudName,
            @Value("${ucn.cloudinary.api-key:}") String apiKey,
            @Value("${ucn.cloudinary.api-secret:}") String apiSecret
    ) {
        this.cloudName = cloudName == null ? "" : cloudName.trim();
        this.apiKey = apiKey == null ? "" : apiKey.trim();
        this.apiSecret = apiSecret == null ? "" : apiSecret.trim();
    }

    @PostMapping(value = "/upload", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<Map<String, Object>> upload(
            @RequestParam("file") MultipartFile file,
            @RequestParam(value = "folder", defaultValue = "general") String folder,
            Authentication auth
    ) {
        if (auth == null || auth.getName() == null) {
            throw ApiException.unauthorized("UNAUTHENTICATED", "Please sign in to upload images.");
        }
        if (file == null || file.isEmpty()) {
            throw ApiException.badRequest("EMPTY_FILE", "Please choose an image file.");
        }
        if (file.getSize() > MAX_BYTES) {
            throw ApiException.badRequest("FILE_TOO_LARGE", "Image must be 5 MB or smaller.");
        }

        String safeFolder = ALLOWED_FOLDERS.contains(folder.toLowerCase()) ? folder.toLowerCase() : "general";
        byte[] bytes;
        try {
            bytes = file.getBytes();
        } catch (IOException ex) {
            throw ApiException.badRequest("READ_FAILED", "Could not read uploaded image.");
        }

        String detectedMime = detectImageMime(bytes);
        if (detectedMime == null) {
            throw ApiException.badRequest("INVALID_IMAGE", "Only valid PNG, JPEG, or WebP images are allowed.");
        }

        if (cloudName.isBlank() || apiKey.isBlank() || apiSecret.isBlank()) {
            throw new ApiException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "MEDIA_PROVIDER_NOT_CONFIGURED",
                    "Cloudinary credentials are not configured on the server yet."
            );
        }

        String targetFolder = "ucn/" + safeFolder;
        String publicId = UUID.randomUUID().toString();
        long timestamp = Instant.now().getEpochSecond();

        // Cloudinary signature: alphabetical params + apiSecret, SHA-1 hex
        String toSign = "folder=" + targetFolder + "&public_id=" + publicId + "&timestamp=" + timestamp + apiSecret;
        String signature = sha1Hex(toSign);

        String boundary = "----UCNBoundary" + UUID.randomUUID().toString().replace("-", "");
        byte[] body = buildMultipartBody(boundary, Map.of(
                "api_key", apiKey,
                "folder", targetFolder,
                "public_id", publicId,
                "timestamp", String.valueOf(timestamp),
                "signature", signature
        ), "file", publicId + extensionFor(detectedMime), detectedMime, bytes);

        try {
            HttpRequest req = HttpRequest.newBuilder()
                    .uri(URI.create("https://api.cloudinary.com/v1_1/" + cloudName + "/image/upload"))
                    .timeout(Duration.ofSeconds(20))
                    .header("Content-Type", "multipart/form-data; boundary=" + boundary)
                    .POST(HttpRequest.BodyPublishers.ofByteArray(body))
                    .build();

            HttpResponse<String> resp = HTTP.send(req, HttpResponse.BodyHandlers.ofString());
            if (resp.statusCode() < 200 || resp.statusCode() >= 300) {
                throw new ApiException(HttpStatus.BAD_GATEWAY, "UPLOAD_FAILED", "Image upload provider returned an error.");
            }

            String secureUrl = extractJsonString(resp.body(), "secure_url");
            if (secureUrl == null || !secureUrl.startsWith("https://")) {
                throw new ApiException(HttpStatus.BAD_GATEWAY, "UPLOAD_FAILED", "Upload provider did not return a valid URL.");
            }

            String fastUrl = optimizeCloudinaryUrl(secureUrl);
            return ResponseEntity.status(HttpStatus.CREATED).body(Map.of(
                    "url", fastUrl,
                    "originalUrl", secureUrl,
                    "folder", targetFolder,
                    "publicId", publicId
            ));
        } catch (ApiException ex) {
            throw ex;
        } catch (InterruptedException ex) {
            Thread.currentThread().interrupt();
            throw new ApiException(HttpStatus.BAD_GATEWAY, "UPLOAD_INTERRUPTED", "Upload interrupted.");
        } catch (Exception ex) {
            throw new ApiException(HttpStatus.BAD_GATEWAY, "UPLOAD_FAILED", "Could not upload image right now.");
        }
    }

    private static String optimizeCloudinaryUrl(String url) {
        int idx = url.indexOf("/upload/");
        if (idx < 0 || url.contains("/upload/f_auto")) return url;
        return url.substring(0, idx + 8) + "f_auto,q_auto,w_1200,c_limit/" + url.substring(idx + 8);
    }

    private static String detectImageMime(byte[] b) {
        if (b.length >= 8
                && (b[0] & 0xFF) == 0x89 && b[1] == 0x50 && b[2] == 0x4E && b[3] == 0x47
                && b[4] == 0x0D && b[5] == 0x0A && b[6] == 0x1A && b[7] == 0x0A) {
            return "image/png";
        }
        if (b.length >= 3 && (b[0] & 0xFF) == 0xFF && (b[1] & 0xFF) == 0xD8 && (b[2] & 0xFF) == 0xFF) {
            return "image/jpeg";
        }
        if (b.length >= 12
                && b[0] == 'R' && b[1] == 'I' && b[2] == 'F' && b[3] == 'F'
                && b[8] == 'W' && b[9] == 'E' && b[10] == 'B' && b[11] == 'P') {
            return "image/webp";
        }
        return null;
    }

    private static String extensionFor(String mime) {
        return switch (mime) {
            case "image/png" -> ".png";
            case "image/webp" -> ".webp";
            default -> ".jpg";
        };
    }

    private static String sha1Hex(String input) {
        try {
            MessageDigest md = MessageDigest.getInstance("SHA-1");
            return HexFormat.of().formatHex(md.digest(input.getBytes(StandardCharsets.UTF_8)));
        } catch (Exception ex) {
            throw new IllegalStateException("SHA-1 unavailable", ex);
        }
    }

    private static byte[] buildMultipartBody(
            String boundary,
            Map<String, String> fields,
            String fileField,
            String fileName,
            String fileMime,
            byte[] fileBytes
    ) {
        try {
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            for (var e : fields.entrySet()) {
                out.write(("--" + boundary + "\r\n").getBytes(StandardCharsets.UTF_8));
                out.write(("Content-Disposition: form-data; name=\"" + e.getKey() + "\"\r\n\r\n").getBytes(StandardCharsets.UTF_8));
                out.write(e.getValue().getBytes(StandardCharsets.UTF_8));
                out.write("\r\n".getBytes(StandardCharsets.UTF_8));
            }
            out.write(("--" + boundary + "\r\n").getBytes(StandardCharsets.UTF_8));
            out.write(("Content-Disposition: form-data; name=\"" + fileField + "\"; filename=\"" + fileName + "\"\r\n").getBytes(StandardCharsets.UTF_8));
            out.write(("Content-Type: " + fileMime + "\r\n\r\n").getBytes(StandardCharsets.UTF_8));
            out.write(fileBytes);
            out.write(("\r\n--" + boundary + "--\r\n").getBytes(StandardCharsets.UTF_8));
            return out.toByteArray();
        } catch (IOException ex) {
            throw new IllegalStateException("Failed to assemble upload payload", ex);
        }
    }

    private static String extractJsonString(String json, String key) {
        String needle = "\"" + key + "\":\"";
        int start = json.indexOf(needle);
        if (start < 0) return null;
        start += needle.length();
        StringBuilder sb = new StringBuilder();
        for (int i = start; i < json.length(); i++) {
            char c = json.charAt(i);
            if (c == '\\' && i + 1 < json.length()) {
                char next = json.charAt(++i);
                if (next == '/' || next == '"' || next == '\\') sb.append(next);
                else sb.append(next);
            } else if (c == '"') {
                return sb.toString();
            } else {
                sb.append(c);
            }
        }
        return null;
    }
}
