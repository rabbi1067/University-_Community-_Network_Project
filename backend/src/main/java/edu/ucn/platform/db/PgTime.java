package edu.ucn.platform.db;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.Instant;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;

/**
 * Safe PostgreSQL TIMESTAMPTZ <-> java.time.Instant converter for JdbcClient.
 * PostgreSQL JDBC (pgjdbc) supports OffsetDateTime natively, whereas passing/reading
 * java.time.Instant directly can throw PSQLException at runtime.
 */
public final class PgTime {

    private PgTime() {}

    public static Instant readInstant(ResultSet rs, String column) throws SQLException {
        OffsetDateTime odt = rs.getObject(column, OffsetDateTime.class);
        return odt != null ? odt.toInstant() : null;
    }

    public static OffsetDateTime toUtc(Instant instant) {
        return instant != null ? instant.atOffset(ZoneOffset.UTC) : null;
    }
}
