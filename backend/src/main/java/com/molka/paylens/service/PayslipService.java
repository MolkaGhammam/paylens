package com.molka.paylens.service;

import com.molka.paylens.api.ResourceNotFoundException;
import com.molka.paylens.payroll.PayrollRule;
import com.molka.paylens.persistence.dto.PayslipDto;
import com.molka.paylens.persistence.dto.PayslipLineDto;
import com.molka.paylens.persistence.entity.Payslip;
import com.molka.paylens.persistence.repository.PayslipRepository;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class PayslipService {

    private final PayslipRepository payslipRepository;

    public PayslipService(PayslipRepository payslipRepository) {
        this.payslipRepository = payslipRepository;
    }

    @Transactional(readOnly = true)
    public List<PayslipDto> getForEmployee(String employeeIdFromToken) {
        Long employeeId = Long.valueOf(employeeIdFromToken);
        return payslipRepository.findByEmployee_IdOrderByPeriodDesc(employeeId)
                .stream()
                .map(this::toDto)
                .toList();
    }

    @Transactional(readOnly = true)
    public PayslipDto getReadablePayslip(
            Long payslipId,
            String employeeIdFromToken,
            String roleFromToken) {
        Long employeeId = Long.valueOf(employeeIdFromToken);
        boolean canReadAnyPayslip = "HR".equals(roleFromToken);
        Payslip payslip = canReadAnyPayslip
                ? payslipRepository.findById(payslipId).orElseThrow(
                        ResourceNotFoundException::new)
                : payslipRepository.findByIdAndEmployee_Id(payslipId, employeeId)
                        .orElseThrow(ResourceNotFoundException::new);
        return toDto(payslip);
    }

    private PayslipDto toDto(Payslip payslip) {
        List<PayslipLineDto> lines = payslip.getLines()
                .stream()
                .map(line -> new PayslipLineDto(
                        line.getRuleId(),
                        line.getLabel(),
                        line.getAmount(),
                        line.getInputs(),
                        PayrollRule.kindOf(line.getRuleId()),
                        PayrollRule.explain(line.getRuleId(), line.getInputs())))
                .toList();
        return new PayslipDto(
                payslip.getId(),
                payslip.getEmployee().getId(),
                payslip.getPayrollRun().getId(),
                payslip.getPeriod(),
                payslip.getGrossSalary(),
                payslip.getContribution(),
                payslip.getTax(),
                payslip.getNetPay(),
                lines);
    }
}
