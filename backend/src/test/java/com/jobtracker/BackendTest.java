package com.jobtracker;

import com.jobtracker.repository.UserRepository;
import java.net.CookieManager;
import java.net.URI;
import java.net.http.*;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import tools.jackson.databind.ObjectMapper;
import static org.junit.jupiter.api.Assertions.*;

@ActiveProfiles("test")
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class BackendTest {
    @LocalServerPort int port;
    @Autowired ObjectMapper json;
    @Autowired UserRepository users;
    @Autowired BCryptPasswordEncoder encoder;
    @Autowired JdbcTemplate jdbc;
    final String password = UUID.randomUUID().toString();
    final HttpClient client = HttpClient.newBuilder().cookieHandler(new CookieManager()).build();
    String token;
    static final String JOB = """
        {"company":"Example","role":"Developer","status":"Applied","date":"2026-12-17",
         "interview":"2026-12-19T11:30","follow":"2026-12-21","notes":"Call back"}
        """;

    String send(String method, String path, String body, int status) throws Exception {
        var request = HttpRequest.newBuilder(URI.create("http://127.0.0.1:" + port + path))
            .header("Content-Type", path.equals("/api/login") ? "application/x-www-form-urlencoded" : "application/json")
            .method(method, HttpRequest.BodyPublishers.ofString(body));
        if (token != null) request.header("X-CSRF-TOKEN", token);
        var response = client.send(request.build(), HttpResponse.BodyHandlers.ofString());
        assertEquals(status, response.statusCode(), method + " " + path);
        return response.body();
    }

    void csrf() throws Exception {
        token = json.readTree(send("GET", "/api/csrf", "", 200)).get("token").asString();
    }

    void register(String email, int status) throws Exception {
        csrf();
        send("POST", "/api/register", """
            {"fullName":"Tester","email":"%s","password":"%s"}
            """.formatted(email, password), status);
    }

    void login(String email) throws Exception {
        csrf();
        send("POST", "/api/login", "email=" + email + "&password=" + password, 204);
        csrf();
    }

    @Test
    void frontendAndAccessControl() throws Exception {
        assertTrue(send("GET", "/", "", 200).contains("Job Application Tracker"));
        send("GET", "/api/applications", "", 401);
        send("POST", "/api/register", "{}", 403);
        csrf();
        send("POST", "/api/register", "{}", 400);
        send("POST", "/api/login", "email=unknown&password=wrong", 401);
    }

    @Test
    void registrationAndLogout() throws Exception {
        register("First@example.org", 201);
        register("first@example.org", 409);
        var hash = users.findByEmail("first@example.org").orElseThrow().passwordHash;
        assertTrue(encoder.matches(password, hash));
        login("first@example.org");
        assertFalse(send("GET", "/api/me", "", 200).contains(hash));
        send("POST", "/api/logout", "", 204);
        send("GET", "/api/me", "", 401);
    }

    @Autowired com.jobtracker.service.NotificationService alerts;

    @Test
    void schedulerPicksUpExistingDatesAndClearsCancelledEvents() throws Exception {
        register("calendar@example.org", 201);
        login("calendar@example.org");
        String inbox = "/api/notifications";
        String base = "/api/applications";
        var later = java.time.LocalDate.now().plusDays(5);
        String input = """
            {"company":"Calendar","role":"Dev","status":"Saved","interview":"%sT12:00","follow":"%s","deadline":"%s"}
            """.formatted(later, later, later);
        long id = json.readTree(send("POST", base, input, 201)).get("id").asLong();
        alerts.checkDates();
        assertEquals("[]", send("GET", inbox, "", 200));
        var now = java.time.LocalDateTime.now().withNano(0);
        jdbc.update("update job_applications set follow_up_date=?, deadline=? where id=?",
                now.toLocalDate(), now.toLocalDate(), id);
        jdbc.update("update interviews set scheduled_at=? where application_id=?", now.plusHours(1), id);
        alerts.checkDates();
        alerts.checkDates();
        assertEquals(3, json.readTree(send("GET", inbox, "", 200)).size());
        send("PUT", base + "/" + id, input, 200);
        assertEquals("[]", send("GET", inbox, "", 200));
        send("DELETE", base + "/" + id, "", 204);
    }

    @Test
    void remindersAndStatus() throws Exception {
        String inbox = "/api/notifications";
        send("GET", inbox, "", 401);
        register("alerts@example.org", 201);
        login("alerts@example.org");
        var now = java.time.LocalDateTime.now().withNano(0);
        String input = """
            {"company":"Acme","role":"Dev","status":"Applied","interview":"%s","follow":"%s","deadline":"%s"}
            """.formatted(now.plusHours(2), now.toLocalDate(), now.toLocalDate().plusDays(1));
        var job = json.readTree(send("POST", "/api/applications", input, 201));
        String path = "/api/applications/" + job.get("id").asLong();
        alerts.checkDates();
        var items = json.readTree(send("GET", inbox, "", 200));
        assertEquals(3, items.size());
        for (String label : new String[]{"Interview", "Follow-up", "deadline"}) assertTrue(items.toString().contains(label));
        String item = inbox + "/" + items.get(0).get("id").asLong();
        send("POST", "/api/logout", "", 204);
        register("outsider@example.org", 201);
        login("outsider@example.org");
        assertEquals("[]", send("GET", inbox, "", 200));
        send("PUT", item + "/read", "", 404);
        send("DELETE", item, "", 404);
        send("POST", "/api/logout", "", 204);
        login("alerts@example.org");
        send("PUT", item + "/read", "", 204);
        assertTrue(json.readTree(send("GET", inbox, "", 200)).get(0).get("read").asBoolean());
        send("DELETE", item, "", 204);
        alerts.checkDates();
        assertEquals(2, json.readTree(send("GET", inbox, "", 200)).size());
        String updated = input.replace("Applied","Interview");
        send("PUT", path, updated, 200);
        send("PUT", path, updated, 200);
        assertEquals(3, json.readTree(send("GET", inbox, "", 200)).size());
        var offered = json.readTree(send("PUT", path, input.replace("Applied","Offered"), 200));
        assertTrue(offered.get("interviewed").asBoolean() && offered.get("receivedOffer").asBoolean());
        send("DELETE", path, "", 204);
        assertEquals("[]", send("GET", inbox, "", 200));
    }

    @Test
    void lifecycleAndOwnership() throws Exception {
        String base = "/api/applications";
        register("owner@example.org", 201);
        login("owner@example.org");
        send("POST", base, "{}", 400);
        send("POST", base, JOB.replace("Applied","Invalid"), 400);
        var saved = json.readTree(send("POST", base, JOB, 201));
        String path = base + "/" + saved.get("id").asLong();
        send("POST", "/api/logout", "", 204);
        register("other@example.org", 201);
        login("other@example.org");
        assertEquals("[]", send("GET", base, "", 200));
        send("GET", path, "", 404);
        send("PUT", path, JOB, 404);
        send("DELETE", path, "", 404);
        send("POST", "/api/logout", "", 204);
        login("owner@example.org");
        String list = send("GET", base, "", 200);
        for (String field : new String[]{"Call back","2026-12-21","2026-12-19T11:30"}) {
            assertTrue(list.contains(field));
        }
        send("PUT", path, JOB.replace("Applied","Interview").replace("11:30","13:00"), 200);
        String updated = send("GET", path, "", 200);
        assertTrue(updated.contains("Interview") && updated.contains("13:00"));
        send("DELETE", path, "", 204);
        send("GET", path, "", 404);
        assertEquals(0, jdbc.queryForObject("select count(*) from interviews", Integer.class));
    }
}
