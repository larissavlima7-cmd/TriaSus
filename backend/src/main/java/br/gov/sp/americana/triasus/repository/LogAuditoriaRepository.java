package br.gov.sp.americana.triasus.repository;
import br.gov.sp.americana.triasus.model.LogAuditoria;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
public interface LogAuditoriaRepository extends JpaRepository<LogAuditoria, Long> {
    List<LogAuditoria> findByEntidadeAfetadaAndRegistroIdOrderByDataHoraAscIdAsc(String entidadeAfetada, Integer registroId);
}
