package com.molka.paylens.persistence.repository;

import com.molka.paylens.persistence.entity.PayrollRun;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

public interface PayrollRunRepository extends JpaRepository<PayrollRun, Long> {

    Page<PayrollRun> findAllByOrderByCreatedAtDescIdDesc(Pageable pageable);

    @Modifying
    @Query("delete from PayrollRun run where not exists "
            + "(select payslip.id from Payslip payslip where payslip.payrollRun = run)")
    int deleteRunsWithoutPayslips();
}
