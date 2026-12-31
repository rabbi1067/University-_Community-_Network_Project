package edu.ucn.search;

import org.springframework.context.annotation.Configuration;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.UUID;

/**
 * Default PostgreSQL public-only search providers.
 * Strictly filters to PUBLISHED / OPEN / ACTIVE records — never searches private user/case tables.
 */
@Configuration
public class PublicSearchProviders {

    @Component
    static class AssociationSearchProvider implements SearchProvider {
        private final JdbcClient jdbc;
        AssociationSearchProvider(JdbcClient jdbc) { this.jdbc = jdbc; }

        @Override
        public List<SearchResultDto> search(String pattern, int limit) {
            return jdbc.sql("""
                    SELECT id, slug, name, status
                    FROM associations
                    WHERE lower(name) LIKE :p ESCAPE '\\' OR lower(slug) LIKE :p ESCAPE '\\'
                    ORDER BY name ASC LIMIT :lim
                    """)
                    .param("p", pattern).param("lim", limit)
                    .query((rs, i) -> new SearchResultDto(
                            "ASSOCIATION",
                            rs.getObject("id", UUID.class),
                            rs.getString("name"),
                            rs.getString("status"),
                            "#association/" + rs.getString("slug")
                    )).list();
        }
    }

    @Component
    static class EventSearchProvider implements SearchProvider {
        private final JdbcClient jdbc;
        EventSearchProvider(JdbcClient jdbc) { this.jdbc = jdbc; }

        @Override
        public List<SearchResultDto> search(String pattern, int limit) {
            return jdbc.sql("""
                    SELECT id, title, venue
                    FROM events
                    WHERE status = 'PUBLISHED' AND audience = 'PUBLIC'
                      AND (lower(title) LIKE :p ESCAPE '\\' OR lower(venue) LIKE :p ESCAPE '\\')
                    ORDER BY starts_at ASC LIMIT :lim
                    """)
                    .param("p", pattern).param("lim", limit)
                    .query((rs, i) -> new SearchResultDto(
                            "EVENT", rs.getObject("id", UUID.class), rs.getString("title"),
                            rs.getString("venue"), "#events/" + rs.getObject("id", UUID.class)
                    )).list();
        }
    }

    @Component
    static class NoticeSearchProvider implements SearchProvider {
        private final JdbcClient jdbc;
        NoticeSearchProvider(JdbcClient jdbc) { this.jdbc = jdbc; }

        @Override
        public List<SearchResultDto> search(String pattern, int limit) {
            return jdbc.sql("""
                    SELECT id, title, audience
                    FROM notices
                    WHERE status = 'PUBLISHED' AND audience = 'PUBLIC'
                      AND (expires_at IS NULL OR expires_at > now())
                      AND lower(title) LIKE :p ESCAPE '\\'
                    ORDER BY publish_at DESC LIMIT :lim
                    """)
                    .param("p", pattern).param("lim", limit)
                    .query((rs, i) -> new SearchResultDto(
                            "NOTICE", rs.getObject("id", UUID.class), rs.getString("title"),
                            "Official notice", "#notices/" + rs.getObject("id", UUID.class)
                    )).list();
        }
    }

    @Component
    static class CampaignSearchProvider implements SearchProvider {
        private final JdbcClient jdbc;
        CampaignSearchProvider(JdbcClient jdbc) { this.jdbc = jdbc; }

        @Override
        public List<SearchResultDto> search(String pattern, int limit) {
            return jdbc.sql("""
                    SELECT id, title, category
                    FROM campaigns
                    WHERE status IN ('PUBLISHED', 'COMPLETED')
                      AND (lower(title) LIKE :p ESCAPE '\\' OR lower(category) LIKE :p ESCAPE '\\')
                    ORDER BY starts_at DESC LIMIT :lim
                    """)
                    .param("p", pattern).param("lim", limit)
                    .query((rs, i) -> new SearchResultDto(
                            "CAMPAIGN", rs.getObject("id", UUID.class), rs.getString("title"),
                            rs.getString("category"), "#campaigns/" + rs.getObject("id", UUID.class)
                    )).list();
        }
    }

    @Component
    static class CareerSearchProvider implements SearchProvider {
        private final JdbcClient jdbc;
        CareerSearchProvider(JdbcClient jdbc) { this.jdbc = jdbc; }

        @Override
        public List<SearchResultDto> search(String pattern, int limit) {
            return jdbc.sql("""
                    SELECT id, title, employer
                    FROM career_listings
                    WHERE status = 'PUBLISHED' AND (deadline IS NULL OR deadline >= CURRENT_DATE)
                      AND (lower(title) LIKE :p ESCAPE '\\' OR lower(employer) LIKE :p ESCAPE '\\')
                    ORDER BY created_at DESC LIMIT :lim
                    """)
                    .param("p", pattern).param("lim", limit)
                    .query((rs, i) -> new SearchResultDto(
                            "CAREER", rs.getObject("id", UUID.class), rs.getString("title"),
                            rs.getString("employer"), "#career/" + rs.getObject("id", UUID.class)
                    )).list();
        }
    }

    @Component
    static class ResearchSearchProvider implements SearchProvider {
        private final JdbcClient jdbc;
        ResearchSearchProvider(JdbcClient jdbc) { this.jdbc = jdbc; }

        @Override
        public List<SearchResultDto> search(String pattern, int limit) {
            return jdbc.sql("""
                    SELECT id, title, domain
                    FROM research_listings
                    WHERE status = 'OPEN'
                      AND (lower(title) LIKE :p ESCAPE '\\' OR lower(domain) LIKE :p ESCAPE '\\')
                    ORDER BY created_at DESC LIMIT :lim
                    """)
                    .param("p", pattern).param("lim", limit)
                    .query((rs, i) -> new SearchResultDto(
                            "RESEARCH", rs.getObject("id", UUID.class), rs.getString("title"),
                            rs.getString("domain"), "#research/" + rs.getObject("id", UUID.class)
                    )).list();
        }
    }

    @Component
    static class HousingSearchProvider implements SearchProvider {
        private final JdbcClient jdbc;
        HousingSearchProvider(JdbcClient jdbc) { this.jdbc = jdbc; }

        @Override
        public List<SearchResultDto> search(String pattern, int limit) {
            return jdbc.sql("""
                    SELECT id, title, area_name
                    FROM housing_listings
                    WHERE status = 'PUBLISHED'
                      AND (lower(title) LIKE :p ESCAPE '\\' OR lower(area_name) LIKE :p ESCAPE '\\')
                    ORDER BY created_at DESC LIMIT :lim
                    """)
                    .param("p", pattern).param("lim", limit)
                    .query((rs, i) -> new SearchResultDto(
                            "HOUSING", rs.getObject("id", UUID.class), rs.getString("title"),
                            rs.getString("area_name"), "#housing/" + rs.getObject("id", UUID.class)
                    )).list();
        }
    }

    @Component
    static class LostFoundSearchProvider implements SearchProvider {
        private final JdbcClient jdbc;
        LostFoundSearchProvider(JdbcClient jdbc) { this.jdbc = jdbc; }

        @Override
        public List<SearchResultDto> search(String pattern, int limit) {
            return jdbc.sql("""
                    SELECT id, title, approximate_location, kind
                    FROM lost_found_listings
                    WHERE status IN ('OPEN', 'CLAIM_PENDING')
                      AND (lower(title) LIKE :p ESCAPE '\\' OR lower(approximate_location) LIKE :p ESCAPE '\\')
                    ORDER BY created_at DESC LIMIT :lim
                    """)
                    .param("p", pattern).param("lim", limit)
                    .query((rs, i) -> new SearchResultDto(
                            "LOST_FOUND", rs.getObject("id", UUID.class), rs.getString("title"),
                            rs.getString("kind") + " · " + rs.getString("approximate_location"),
                            "#lost-found/" + rs.getObject("id", UUID.class)
                    )).list();
        }
    }
}
