package com.medimind.security;

import com.medimind.entity.Role;

public record AuthUser(Long id, String email, Role role) {}
