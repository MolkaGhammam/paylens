package com.molka.paylens.account.dto;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.fasterxml.jackson.annotation.JsonSetter;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public class UpdateProfileRequest {
    @Size(max = 50) @Pattern(regexp = "(?s).*\\S.*")
    private String firstName;
    @Size(max = 50) @Pattern(regexp = "(?s).*\\S.*")
    private String lastName;
    @Size(max = 30) @Pattern(regexp = "^$|^(?=.*[0-9])[+0-9 ()-]+$")
    private String phone;
    @Pattern(regexp = "en|fr|ar")
    private String preferredLanguage;
    @JsonIgnore private boolean phoneProvided;

    public String getFirstName() { return firstName; }
    public void setFirstName(String firstName) { this.firstName = firstName; }
    public String getLastName() { return lastName; }
    public void setLastName(String lastName) { this.lastName = lastName; }
    public String getPhone() { return phone; }
    @JsonSetter("phone") public void setPhone(String phone) { this.phone = phone; this.phoneProvided = true; }
    public String getPreferredLanguage() { return preferredLanguage; }
    public void setPreferredLanguage(String preferredLanguage) { this.preferredLanguage = preferredLanguage; }
    @JsonIgnore public boolean isPhoneProvided() { return phoneProvided; }
}
