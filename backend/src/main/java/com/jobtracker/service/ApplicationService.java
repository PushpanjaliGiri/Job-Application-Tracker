package com.jobtracker.service;

import com.jobtracker.dto.ApplicationDto;
import com.jobtracker.entity.*;
import com.jobtracker.repository.*;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
@Transactional
public class ApplicationService {
    private final ApplicationRepository jobs;
    private final UserRepository users;

    private final NotificationService alerts;

    public ApplicationService(ApplicationRepository jobs, UserRepository users, NotificationService alerts) {
        this.alerts = alerts;
        this.jobs = jobs;
        this.users = users;
    }

    private String email() {
        return SecurityContextHolder.getContext().getAuthentication().getName();
    }

    private JobApplication owned(long id) {
        return jobs.findByIdAndOwnerEmail(id, email())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
    }

    public List<ApplicationDto> list() {
        return jobs.findByOwnerEmailOrderByIdDesc(email()).stream().map(this::dto).toList();
    }

    public ApplicationDto get(long id) {
        return dto(owned(id));
    }

    public ApplicationDto create(ApplicationDto input) {
        JobApplication job = new JobApplication();
        job.owner = users.findByEmail(email()).orElseThrow();
        return save(job, input);
    }

    public ApplicationDto update(long id, ApplicationDto input) {
        return save(owned(id), input);
    }

    public void delete(long id) {
        var job = owned(id);
        alerts.removeAll(job);
        jobs.delete(job);
    }

    private ApplicationDto save(JobApplication job, ApplicationDto input) {
        job.company = input.company().strip();
        job.role = input.role().strip();
        job.salary = input.salary();
        job.location = input.location();
        job.url = input.url();
        job.applicationDate = input.date();
        var previous = job.status;
        job.deadline = input.deadline();
        job.status = input.status();
        job.interviewed = Boolean.TRUE.equals(job.interviewed) || previous == ApplicationStatus.Interview
                || job.status == ApplicationStatus.Interview;
        job.receivedOffer = Boolean.TRUE.equals(job.receivedOffer) || previous == ApplicationStatus.Offered
                || job.status == ApplicationStatus.Offered;
        job.followUpDate = input.follow();
        job.notes = input.notes();
        // The current editor schedules a single interview per application.
        if (input.interview() == null) {
            job.interviews.clear();
        } else {
            if (job.interviews.isEmpty()) {
                Interview interview = new Interview();
                interview.application = job;
                job.interviews.add(interview);
            }
            job.interviews.getFirst().scheduledAt = input.interview();
        }
        jobs.save(job);
        alerts.refresh(job);
        if (previous != null && previous != job.status) {
            alerts.status(job, previous);
        }
        return dto(job);
    }

    private ApplicationDto dto(JobApplication job) {
        var interview = job.interviews.isEmpty() ? null : job.interviews.getFirst().scheduledAt;
        return new ApplicationDto(job.id, job.company, job.role, job.salary, job.location,
                job.url, job.applicationDate, job.status, interview, job.followUpDate, job.deadline,
                job.interviewed, job.receivedOffer, job.notes);
    }
}
