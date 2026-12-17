package com.jobtracker.service;

import com.jobtracker.entity.*;
import com.jobtracker.repository.*;
import java.time.*;
import java.util.*;
import org.springframework.scheduling.annotation.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@EnableScheduling
@Transactional
public class NotificationService {
    private final ApplicationRepository jobs;
    private final NotificationRepository notifications;

    public NotificationService(ApplicationRepository jobs, NotificationRepository notifications) {
        this.jobs = jobs;
        this.notifications = notifications;
    }

    @Scheduled(fixedDelay = 60000)
    public void checkDates() {
        var now = LocalDateTime.now();
        var today = now.toLocalDate();
        for (long id : jobs.due(today, today.plusDays(1), now, now.plusHours(24))) {
            jobs.findLockedById(id).ifPresent(this::refresh);
        }
    }

    void removeAll(JobApplication job) {
        notifications.deleteByApplication(job);
    }

    void status(JobApplication job, ApplicationStatus previous) {
        add(job, null, previous + " to " + job.status);
    }

    private void add(JobApplication job, String key, String detail) {
        var alert = new Notification();
        alert.owner = job.owner;
        alert.application = job;
        alert.createdAt = Instant.now();
        alert.eventKey = key;
        alert.message = detail + " - " + job.company + " / " + job.role;
        if (alert.message.length() > 255) alert.message = alert.message.substring(0, 252) + "...";
        notifications.save(alert);
    }

    void refresh(JobApplication job) {
        var now = LocalDateTime.now();
        var today = now.toLocalDate();
        Map<String, Boolean> events = new LinkedHashMap<>();
        if (job.followUpDate != null)
            events.put("Follow-up: " + job.followUpDate, today.equals(job.followUpDate));
        if (job.deadline != null)
            events.put("Application deadline: " + job.deadline,
                    today.equals(job.deadline) || today.plusDays(1).equals(job.deadline));
        for (var interview : job.interviews) {
            var at = interview.scheduledAt;
            events.put("Interview: " + at.withNano(0).toString().replace('T', ' '),
                    !at.isBefore(now) && !at.isAfter(now.plusHours(24)));
        }
        // Keep dismissed keys so polling cannot recreate a deleted reminder.
        for (var existing : notifications.findByApplicationAndEventKeyIsNotNull(job)) {
            if (events.remove(existing.eventKey.substring(existing.eventKey.indexOf('/') + 1)) == null)
                notifications.delete(existing);
        }
        events.forEach((detail, due) -> {
            if (due) add(job, job.id + "/" + detail, detail);
        });
    }
}
