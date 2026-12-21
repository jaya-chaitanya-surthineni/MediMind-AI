package com.medimind.controller;

import com.medimind.dto.Dtos.*;
import com.medimind.security.AuthUser;
import com.medimind.service.AccountService;
import com.medimind.service.AuditService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/account")
@RequiredArgsConstructor
public class AccountController {
    private final AccountService account;
    private final AuditService audit;

    @GetMapping
    public UserDto me(@AuthenticationPrincipal AuthUser me) { return account.me(me.id()); }

    @PutMapping
    public UserDto update(@AuthenticationPrincipal AuthUser me, @Valid @RequestBody AccountUpdate r) { return account.updateName(me.id(), r); }

    @PutMapping("/password")
    public ResponseEntity<Void> password(@AuthenticationPrincipal AuthUser me, @Valid @RequestBody PasswordChange r) {
        account.changePassword(me.id(), r);
        return ResponseEntity.noContent().build();
    }

    @PutMapping("/privacy")
    public UserDto privacy(@AuthenticationPrincipal AuthUser me, @RequestBody PrivacyUpdate r) { return account.updatePrivacy(me.id(), r); }

    @GetMapping("/audit")
    public List<AuditDto> audit(@AuthenticationPrincipal AuthUser me) { return audit.recent(me.id()); }

    @DeleteMapping
    public ResponseEntity<Void> delete(@AuthenticationPrincipal AuthUser me, @Valid @RequestBody DeleteAccountRequest r) {
        account.delete(me.id(), r);
        return ResponseEntity.noContent().build();
    }
}
