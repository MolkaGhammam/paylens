package com.molka.paylens.account.dto;

public record ProfileResponse(Long id, String name, String firstName, String lastName,
        String phone, String preferredLanguage, String email, String role, boolean demo) { }
