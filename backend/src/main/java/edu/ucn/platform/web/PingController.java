package edu.ucn.platform.web;

import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;
import java.util.Map;

/**
 * Lightweight, zero-DB keep-alive endpoint for uptime monitors (UptimeRobot / Cron-Job.org).
 * Keeps the Render container warm in <1ms without waking or querying PostgreSQL.
 */
@RestController
@RequestMapping("/api/v1/public")
public class PingController {

    @GetMapping("/ping")
    public ResponseEntity<Map<String, Object>> ping() {
        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .body(Map.of(
                        "status", "UP",
                        "service", "ucn-backend",
                        "timestamp", Instant.now().toString()
                ));
    }
}
