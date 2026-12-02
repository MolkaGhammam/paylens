package com.molka.paylens.persistence.repository;

import com.molka.paylens.persistence.entity.PayrollRun;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PayrollRunRepository extends JpaRepository<PayrollRun, Long> {

    Page<PayrollRun> findAllByOrderByCreatedAtDescIdDesc(Pageable pageable);
}
