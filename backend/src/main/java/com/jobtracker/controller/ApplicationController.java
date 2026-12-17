package com.jobtracker.controller;

import com.jobtracker.dto.ApplicationDto;
import com.jobtracker.service.ApplicationService;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/applications")
public class ApplicationController {
    private final ApplicationService service;

    public ApplicationController(ApplicationService service) {
        this.service = service;
    }

    @GetMapping
    public List<ApplicationDto> list() {
        return service.list();
    }

    @GetMapping("/{id}")
    public ApplicationDto get(@PathVariable long id) {
        return service.get(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ApplicationDto create(@Valid @RequestBody ApplicationDto input) {
        return service.create(input);
    }

    @PutMapping("/{id}")
    public ApplicationDto update(@PathVariable long id, @Valid @RequestBody ApplicationDto input) {
        return service.update(id, input);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable long id) {
        service.delete(id);
    }
}
