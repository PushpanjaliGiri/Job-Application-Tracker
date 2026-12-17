package com.jobtracker.controller;

import java.util.Map;
import java.util.Optional;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.dao.DataAccessException;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class HealthController {
    private final Optional<JdbcTemplate> database;

    public HealthController(Optional<JdbcTemplate> database) {
        this.database = database;
    }

    @GetMapping("/api/health")
    public Map<String, String> health() {
        if (database.isEmpty()) {
            return Map.of("status", "UP", "database", "DISABLED");
        }
        try {
            String schema = database.get().queryForObject("SELECT DATABASE()", String.class);
            if ("job_tracker_db".equals(schema)) {
                return Map.of("status", "UP", "database", schema);
            }
        } catch (DataAccessException unavailable) {
            // Keep connection details out of the public response.
        }
        throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE);
    }

    @GetMapping("/api/csrf")
    public Map<String, String> csrf(CsrfToken token) {
        return Map.of("token", token.getToken());
    }
}
