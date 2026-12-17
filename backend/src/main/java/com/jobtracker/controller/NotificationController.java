package com.jobtracker.controller;

import com.jobtracker.entity.Notification;
import com.jobtracker.repository.NotificationRepository;
import java.security.Principal;
import java.time.Instant;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/notifications")
@Transactional
public class NotificationController {
    private final NotificationRepository notifications;

    public NotificationController(NotificationRepository notifications) {
        this.notifications = notifications;
    }

    record Item(Long id, String message, Instant createdAt, boolean read) {}

    @GetMapping
    public List<Item> list(Principal user) {
        return notifications.findByOwnerEmailAndDeletedAtIsNullOrderByCreatedAtDescIdDesc(user.getName())
                .stream().map(n -> new Item(n.id, n.message, n.createdAt, n.readByUser)).toList();
    }

    private Notification owned(long id, Principal user) {
        return notifications.findByIdAndOwnerEmailAndDeletedAtIsNull(id, user.getName())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
    }

    @PutMapping("/{id}/read")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void read(@PathVariable long id, Principal user) {
        owned(id, user).readByUser = true;
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable long id, Principal user) {
        var item = owned(id, user);
        if (item.eventKey == null) notifications.delete(item);
        else item.deletedAt = Instant.now();
    }
}
