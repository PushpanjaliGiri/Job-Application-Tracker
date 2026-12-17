package com.jobtracker.repository;

import com.jobtracker.entity.JobApplication;
import com.jobtracker.entity.Notification;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface NotificationRepository extends JpaRepository<Notification, Long> {
    List<Notification> findByOwnerEmailAndDeletedAtIsNullOrderByCreatedAtDescIdDesc(String email);
    Optional<Notification> findByIdAndOwnerEmailAndDeletedAtIsNull(long id, String email);
    List<Notification> findByApplicationAndEventKeyIsNotNull(JobApplication job);
    void deleteByApplication(JobApplication job);
}
