package com.medimind.controller;

import com.medimind.dto.Dtos.AdminStats;
import com.medimind.repository.DocumentRepository;
import com.medimind.repository.HealthParameterRepository;
import com.medimind.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** Aggregate counts only. Administrators can NOT read patient documents or values. */
@RestController
@RequestMapping("/api/admin")
@RequiredArgsConstructor
public class AdminController {
    private final UserRepository users;
    private final DocumentRepository docs;
    private final HealthParameterRepository params;

    @GetMapping("/stats")
    public AdminStats stats() { return new AdminStats(users.count(), docs.count(), params.count()); }
}
