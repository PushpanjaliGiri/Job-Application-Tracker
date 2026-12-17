package com.jobtracker.config;

import java.util.HashSet;
import java.util.Set;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

@Component
@Profile("mysql")
public class SchemaVerification implements ApplicationRunner {
    private static final Logger log = LoggerFactory.getLogger(SchemaVerification.class);
    private final JdbcTemplate jdbc;

    public SchemaVerification(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public void run(ApplicationArguments args) {
        String schema = jdbc.queryForObject("SELECT DATABASE()", String.class);
        if (!"job_tracker_db".equals(schema)) {
            throw new IllegalStateException("Unexpected MySQL schema");
        }
        Set<String> expected = new HashSet<>(Set.of(
            "users.id PRIMARY", "job_applications.id PRIMARY",
            "interviews.id PRIMARY", "notifications.id PRIMARY",
            "job_applications.owner_id users.id",
            "interviews.application_id job_applications.id",
            "notifications.owner_id users.id",
            "notifications.application_id job_applications.id"
        ));
        var actual = jdbc.queryForList("""
            SELECT CONCAT(TABLE_NAME, '.', COLUMN_NAME, ' ',
                IF(CONSTRAINT_NAME = 'PRIMARY', 'PRIMARY',
                   CONCAT(REFERENCED_TABLE_NAME, '.', REFERENCED_COLUMN_NAME)))
            FROM information_schema.KEY_COLUMN_USAGE
            WHERE TABLE_SCHEMA = DATABASE()
              AND (CONSTRAINT_NAME = 'PRIMARY' OR REFERENCED_TABLE_SCHEMA = DATABASE())
            """, String.class);
        expected.removeAll(actual);
        if (!expected.isEmpty()) {
            throw new IllegalStateException("Missing MySQL keys: " + expected);
        }
        log.info("Verified job_tracker_db: 4 tables, 4 primary keys and 4 foreign keys");
    }
}
