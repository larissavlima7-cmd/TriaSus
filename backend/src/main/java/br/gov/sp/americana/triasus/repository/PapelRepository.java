package br.gov.sp.americana.triasus.repository;
import br.gov.sp.americana.triasus.model.Papel;
import br.gov.sp.americana.triasus.model.PapelNome;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface PapelRepository extends JpaRepository<Papel, Integer> {
    Optional<Papel> findByNome(PapelNome nome);
}
