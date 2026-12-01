package br.gov.sp.americana.triasus.repository;

import br.gov.sp.americana.triasus.model.Paciente;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface PacienteRepository extends JpaRepository<Paciente, Integer> {
    Optional<Paciente> findByUsuarioId(Integer usuarioId);
    Optional<Paciente> findByCartaoSus(String cartaoSus);

    @Query("""
            select p from Paciente p join fetch p.usuario u
            where p.unidadeReferencia.id in :unidadeIds
              and (lower(u.nome) like lower(concat('%', :termo, '%'))
                   or u.cpf = :documento or p.cartaoSus = :documento)
            order by u.nome
            """)
    List<Paciente> buscarParaAtendimentoAssistido(
            @Param("unidadeIds") List<Integer> unidadeIds,
            @Param("termo") String termo,
            @Param("documento") String documento
    );
}

