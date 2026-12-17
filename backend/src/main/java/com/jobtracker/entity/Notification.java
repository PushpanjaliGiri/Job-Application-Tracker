package com.jobtracker.entity;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "notifications")
public class Notification {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Long id;

    @ManyToOne(optional = false)
    public User owner;
    @ManyToOne
    public JobApplication application;
    @Column(nullable = false)
    public String message;
    @Column(unique = true)
    public String eventKey;
    public Instant deletedAt;
    public Instant createdAt;
    public boolean readByUser;
}
