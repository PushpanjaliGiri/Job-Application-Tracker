package com.jobtracker.controller;

import com.jobtracker.entity.User;
import com.jobtracker.repository.UserRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.nio.charset.StandardCharsets;
import java.security.Principal;
import java.util.Locale;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api")
public class AccountController {
    private final UserRepository users;
    private final BCryptPasswordEncoder encoder;

    public AccountController(UserRepository users, BCryptPasswordEncoder encoder) {
        this.users = users;
        this.encoder = encoder;
    }

    public record Registration(@NotBlank @Size(max=80) String fullName,
                               @Email @NotBlank @Size(max=255) String email,
                               @NotBlank @Size(min=8, max=72) String password) {}
    public record Profile(String fullName, String email) {}

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    public void register(@Valid @RequestBody Registration input) {
        if (input.password().getBytes(StandardCharsets.UTF_8).length > 72) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        }
        User user = new User();
        user.fullName = input.fullName().strip();
        user.email = input.email().strip().toLowerCase(Locale.ROOT);
        user.passwordHash = encoder.encode(input.password());
        try {
            users.saveAndFlush(user);
        } catch (DataIntegrityViolationException duplicate) {
            throw new ResponseStatusException(HttpStatus.CONFLICT);
        }
    }

    @GetMapping("/me")
    public Profile profile(Principal principal) {
        User user = users.findByEmail(principal.getName()).orElseThrow();
        return new Profile(user.fullName, user.email);
    }
}
