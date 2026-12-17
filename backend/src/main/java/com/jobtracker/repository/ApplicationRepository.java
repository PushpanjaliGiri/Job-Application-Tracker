package com.jobtracker.repository;

import com.jobtracker.entity.JobApplication;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ApplicationRepository extends JpaRepository<JobApplication, Long> {
    @EntityGraph(attributePaths = "interviews")
    List<JobApplication> findByOwnerEmailOrderByIdDesc(String email);

    @org.springframework.data.jpa.repository.Lock(jakarta.persistence.LockModeType.PESSIMISTIC_WRITE)
    Optional<JobApplication> findLockedById(long id);

    @org.springframework.data.jpa.repository.Query("""
        select distinct j.id from JobApplication j left join j.interviews i
        where j.deadline between :today and :tomorrow or j.followUpDate = :today
        or i.scheduledAt between :now and :until
        """)
    List<Long> due(java.time.LocalDate today, java.time.LocalDate tomorrow,
                   java.time.LocalDateTime now, java.time.LocalDateTime until);

    @org.springframework.data.jpa.repository.Lock(jakarta.persistence.LockModeType.PESSIMISTIC_WRITE)
    Optional<JobApplication> findByIdAndOwnerEmail(long id, String email);
}
