package com.molka.paylens.service;

import com.molka.paylens.payroll.PayrollLine;
import com.molka.paylens.payroll.PayrollRule;
import com.molka.paylens.payroll.PayrollRulesEngine;
import com.molka.paylens.payroll.PayslipResult;
import com.molka.paylens.persistence.entity.Employee;
import com.molka.paylens.persistence.entity.PayrollRun;
import com.molka.paylens.persistence.entity.Payslip;
import com.molka.paylens.persistence.entity.PayslipLine;
import java.math.BigDecimal;
import org.springframework.stereotype.Component;

@Component
public class PayslipCalculator {

    private final PayrollRulesEngine engine;

    public PayslipCalculator(PayrollRulesEngine engine) {
        this.engine = engine;
    }

    public Payslip calculate(Employee employee, PayrollRun run, BigDecimal grossSalary) {
        PayslipResult result = engine.calculate(grossSalary);
        Payslip payslip = new Payslip(
                employee,
                run,
                result.grossSalary(),
                result.contribution(),
                result.tax(),
                result.netPay());
        for (PayrollLine line : result.lines()) {
            payslip.addLine(new PayslipLine(
                    line.ruleId(),
                    PayrollRule.labelFor(line.ruleId()),
                    line.amount(),
                    line.inputs()));
        }
        return payslip;
    }
}
