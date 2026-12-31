package edu.ucn.platform.db;

import org.junit.jupiter.api.Test;

import java.sql.ResultSet;
import java.time.Instant;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class PgTimeTest {

    @Test
    void readInstant_convertsOffsetDateTimeToInstant() throws Exception {
        ResultSet rs = mock(ResultSet.class);
        OffsetDateTime odt = OffsetDateTime.of(2026, 12, 20, 13, 30, 0, 0, ZoneOffset.UTC);
        when(rs.getObject("starts_at", OffsetDateTime.class)).thenReturn(odt);

        Instant result = PgTime.readInstant(rs, "starts_at");

        assertThat(result).isEqualTo(odt.toInstant());
    }

    @Test
    void readInstant_nullColumn_returnsNull() throws Exception {
        ResultSet rs = mock(ResultSet.class);
        when(rs.getObject("read_at", OffsetDateTime.class)).thenReturn(null);

        assertThat(PgTime.readInstant(rs, "read_at")).isNull();
    }

    @Test
    void toUtc_convertsInstantAndHandlesNull() {
        Instant now = Instant.parse("2026-12-20T13:30:00Z");
        assertThat(PgTime.toUtc(now)).isEqualTo(now.atOffset(ZoneOffset.UTC));
        assertThat(PgTime.toUtc(null)).isNull();
    }
}
