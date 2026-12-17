package com.jobtracker.entity;

import jakarta.persistence.*;
import java.time.LocalDate;

@Entity
@Table(name = "job_applications")
public class JobApplication {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Long id;

    @ManyToOne(optional = false)
    public User owner;
    @Column(nullable = false)
    public String company;
    @Column(nullable = false)
    public String role;
    public String salary;
    public String location;
    @Column(length = 2048)
    public String url;
    public LocalDate applicationDate;
    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    public ApplicationStatus status;
    public LocalDate followUpDate;
    public LocalDate deadline;
    public Boolean interviewed;
    public Boolean receivedOffer;
    @Column(length = 5000)
    public String notes;

    @OneToMany(mappedBy = "application", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("scheduledAt ASC")
    public java.util.List<Interview> interviews = new java.util.ArrayList<>();
}
