package edu.ucn.geography;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

/**
 * Public read API for divisions, districts, and upazilas.
 */
@RestController
@RequestMapping("/api/v1/public/geography")
public class GeographyController {

    public record GeoAreaDto(UUID id, UUID parentId, String kind, String code, String nameEn, String nameBn) {}

    private final JdbcClient jdbc;

    public GeographyController(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    @GetMapping("/areas")
    public List<GeoAreaDto> listAreas(@RequestParam(defaultValue = "DIVISION") String kind) {
        String safeKind = kind.trim().toUpperCase();
        return jdbc.sql("""
                SELECT id, parent_id, kind, code, name_en, name_bn
                FROM geo_areas
                WHERE kind = :kind
                ORDER BY name_en ASC
                """)
                .param("kind", safeKind)
                .query((rs, rowNum) -> new GeoAreaDto(
                        rs.getObject("id", UUID.class),
                        rs.getObject("parent_id", UUID.class),
                        rs.getString("kind"),
                        rs.getString("code"),
                        rs.getString("name_en"),
                        rs.getString("name_bn")
                ))
                .list();
    }
}
