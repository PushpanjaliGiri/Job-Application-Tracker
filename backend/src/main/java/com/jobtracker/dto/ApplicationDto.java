package com.jobtracker.dto;

import com.jobtracker.entity.ApplicationStatus;
import jakarta.validation.constraints.*;
import java.time.LocalDate;
import java.time.LocalDateTime;

public record ApplicationDto(
    Long id,
    @NotBlank @Size(max = 255) String company,
    @NotBlank @Size(max = 255) String role,
    @Size(max = 255) String salary,
    @Size(max = 255) String location,
    @Size(max = 2048) @Pattern(regexp = "(?i)(https?://[^\\s]+)?") String url,
    LocalDate date,
    @NotNull ApplicationStatus status,
    LocalDateTime interview,
    LocalDate follow,
    LocalDate deadline, Boolean interviewed, Boolean receivedOffer,
    @Size(max = 5000) String notes
) {
}
