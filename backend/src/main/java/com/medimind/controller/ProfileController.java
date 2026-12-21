package com.medimind.controller;

import com.medimind.dto.Dtos.ProfileDto;
import com.medimind.security.AuthUser;
import com.medimind.service.ProfileService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/profile")
@RequiredArgsConstructor
public class ProfileController {
    private final ProfileService profiles;

    @GetMapping
    public ProfileDto get(@AuthenticationPrincipal AuthUser me) { return profiles.get(me.id()); }

    @PutMapping
    public ProfileDto update(@AuthenticationPrincipal AuthUser me, @Valid @RequestBody ProfileDto d) { return profiles.update(me.id(), d); }
}
