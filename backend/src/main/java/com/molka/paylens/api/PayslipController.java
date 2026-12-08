package com.molka.paylens.api;

import com.molka.paylens.api.dto.PayslipExplanationDto;
import com.molka.paylens.persistence.dto.PayslipDto;
import com.molka.paylens.service.PayslipExplanationService;
import com.molka.paylens.service.PayslipService;
import java.util.List;
import java.util.Locale;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/payslips")
public class PayslipController {

    private final PayslipService payslipService;
    private final PayslipExplanationService explanationService;

    public PayslipController(
            PayslipService payslipService,
            PayslipExplanationService explanationService) {
        this.payslipService = payslipService;
        this.explanationService = explanationService;
    }

    @GetMapping("/me")
    public List<PayslipDto> getMyPayslips(@AuthenticationPrincipal Jwt jwt, Locale locale) {
        return payslipService.getForEmployee(jwt.getSubject(), locale);
    }

    @GetMapping("/{id}")
    public PayslipDto getPayslip(
            @PathVariable Long id,
            @AuthenticationPrincipal Jwt jwt,
            Locale locale) {
        return payslipService.getReadablePayslip(
                id,
                jwt.getSubject(),
                jwt.getClaimAsString("role"),
                locale);
    }

    @GetMapping("/{id}/explanation")
    public PayslipExplanationDto getExplanation(
            @PathVariable Long id,
            @AuthenticationPrincipal Jwt jwt) {
        return explanationService.getExplanation(
                id,
                jwt.getSubject(),
                jwt.getClaimAsString("role"));
    }
}
