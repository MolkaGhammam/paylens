package com.molka.paylens.persistence.repository;

import com.molka.paylens.persistence.entity.Payslip;
import java.math.BigDecimal;
import java.time.YearMonth;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface PayslipRepository extends JpaRepository<Payslip, Long> {

    List<Payslip> findByEmployeeId(Long employeeId);

    List<Payslip> findByEmployee_IdOrderByPeriodDesc(Long employeeId);

    boolean existsByEmployee_IdAndPeriod(Long employeeId, YearMonth period);

    interface RunTotals {
        long getPayslips();

        BigDecimal getGross();

        BigDecimal getNet();
    }

    @Query("select count(payslip) as payslips, sum(payslip.grossSalary) as gross, sum(payslip.netPay) as net "
            + "from Payslip payslip where payslip.payrollRun.id = :runId")
    RunTotals totalsForRun(@Param("runId") Long runId);

    List<Payslip> findByEmployee_DemoAccountTrue();

    Optional<Payslip> findByIdAndEmployee_Id(Long id, Long employeeId);
}
