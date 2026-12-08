package com.molka.paylens.payroll;

/** What a payslip line represents, so clients can present it without knowing rule IDs. */
public enum PayrollLineKind {
    GROSS,
    CONTRIBUTION,
    TAX,
    NET,
    OTHER
}
