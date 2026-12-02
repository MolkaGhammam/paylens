package com.molka.paylens.service;

import com.molka.paylens.api.dto.PayslipExplanationDto;
import com.molka.paylens.persistence.dto.PayslipDto;
import com.molka.paylens.persistence.dto.PayslipLineDto;
import java.math.RoundingMode;
import java.util.Map;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class PayslipExplanationService {

    private final PayslipService payslipService;

    public PayslipExplanationService(PayslipService payslipService) {
        this.payslipService = payslipService;
    }

    @Transactional(readOnly = true)
    public PayslipExplanationDto getExplanation(
            Long payslipId,
            String employeeIdFromToken,
            String roleFromToken) {
        PayslipDto payslip = payslipService.getReadablePayslip(
                payslipId,
                employeeIdFromToken,
                roleFromToken);
        String explanation = payslip.lines()
                .stream()
                .map(this::formatLine)
                .collect(Collectors.joining("\n"));
        return new PayslipExplanationDto(payslip.id(), explanation);
    }

    private String formatLine(PayslipLineDto line) {
        String inputs = line.inputs()
                .entrySet()
                .stream()
                .sorted(Map.Entry.comparingByKey())
                .map(input -> input.getKey() + "=" + input.getValue().toPlainString())
                .collect(Collectors.joining(", "));
        String amount = line.amount()
                .setScale(2, RoundingMode.UNNECESSARY)
                .toPlainString();
        return "ruleId=" + line.ruleId()
                + "; label=" + line.label()
                + "; inputs=" + inputs
                + "; amount=" + amount;
    }
}
