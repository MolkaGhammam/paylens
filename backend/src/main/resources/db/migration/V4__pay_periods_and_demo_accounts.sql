ALTER TABLE payroll_runs ADD COLUMN period DATE;
UPDATE payroll_runs SET period = CAST(DATE_TRUNC('MONTH', created_at) AS DATE);
ALTER TABLE payroll_runs ALTER COLUMN period SET NOT NULL;

ALTER TABLE payslips ADD COLUMN period DATE;
UPDATE payslips SET period = (
    SELECT payroll_runs.period FROM payroll_runs WHERE payroll_runs.id = payslips.payroll_run_id
);
ALTER TABLE payslips ALTER COLUMN period SET NOT NULL;
ALTER TABLE payslips ADD CONSTRAINT uk_payslips_employee_period UNIQUE (employee_id, period);

ALTER TABLE employees ADD COLUMN demo_account BOOLEAN NOT NULL DEFAULT FALSE;
