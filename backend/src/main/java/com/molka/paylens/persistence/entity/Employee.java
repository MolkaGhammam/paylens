package com.molka.paylens.persistence.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;

@Entity
@Table(
        name = "employees",
        uniqueConstraints = @UniqueConstraint(
                name = "uk_employees_email",
                columnNames = "email"))
public class Employee {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 320)
    private String email;

    @Column(name = "display_name", length = 120)
    private String displayName;

    @Column(name = "first_name", length = 50)
    private String firstName;

    @Column(name = "last_name", length = 50)
    private String lastName;

    @Column(length = 30)
    private String phone;

    @Column(name = "preferred_language", nullable = false, length = 2)
    private String preferredLanguage = "en";

    @Column(name = "session_version", nullable = false)
    private long sessionVersion;

    @Column(name = "password_hash", nullable = false, length = 255)
    private String passwordHash;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 16)
    private EmployeeRole role;

    @Column(name = "demo_account", nullable = false)
    private boolean demoAccount;

    protected Employee() {
    }

    public Employee(String email, String passwordHash, EmployeeRole role) {
        this.email = email;
        this.passwordHash = passwordHash;
        this.role = role;
    }

    public Long getId() {
        return id;
    }

    public String getEmail() {
        return email;
    }

    public String getDisplayName() { return displayName; }

    public long getSessionVersion() { return sessionVersion; }
    public String getFirstName() { return firstName; }
    public String getLastName() { return lastName; }
    public String getPhone() { return phone; }
    public String getPreferredLanguage() { return preferredLanguage; }

    public void updatePersonalDetails(String firstName, String lastName, String phone, String language) {
        this.firstName = firstName;
        this.lastName = lastName;
        this.phone = phone;
        this.preferredLanguage = language;
        if (firstName != null && lastName != null) this.displayName = firstName + " " + lastName;
    }

    public void updateProfile(String name, String email) {
        this.displayName = name;
        this.email = email;
    }

    public void changePassword(String passwordHash) {
        this.passwordHash = passwordHash;
        revokeSessions();
    }

    public void revokeSessions() { sessionVersion++; }

    public String getPasswordHash() {
        return passwordHash;
    }

    public boolean isDemoAccount() {
        return demoAccount;
    }

    public void markAsDemoAccount() {
        this.demoAccount = true;
    }

    public EmployeeRole getRole() {
        return role;
    }
}
