package br.gov.sp.americana.triasus.service;

import br.gov.sp.americana.triasus.model.LogAuditoria;
import br.gov.sp.americana.triasus.model.Usuario;
import br.gov.sp.americana.triasus.repository.LogAuditoriaRepository;
import br.gov.sp.americana.triasus.repository.UsuarioRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class AuditoriaService {

    private final LogAuditoriaRepository logAuditoriaRepository;
    private final UsuarioRepository usuarioRepository;

    public AuditoriaService(LogAuditoriaRepository logAuditoriaRepository, UsuarioRepository usuarioRepository) {
        this.logAuditoriaRepository = logAuditoriaRepository;
        this.usuarioRepository = usuarioRepository;
    }

    private static final String HISTORICO = "historico_solicitacao";

    /** Grava uma mudança de situação na mesma transação da operação, para a linha do tempo. */
    @Transactional
    public void registrarHistorico(Integer usuarioId, Integer solicitacaoId, String status, String descricao, String ipOrigem) {
        LogAuditoria evento = new LogAuditoria();
        if (usuarioId != null) {
            evento.setUsuario(usuarioRepository.findById(usuarioId).orElse(null));
        }
        evento.setAcao(status);
        evento.setEntidadeAfetada(HISTORICO);
        evento.setRegistroId(solicitacaoId);
        evento.setDetalhes(descricao);
        evento.setIpOrigem(ipOrigem);
        evento.setDataHora(LocalDateTime.now());
        logAuditoriaRepository.save(evento);
    }

    @Transactional(readOnly = true)
    public List<LogAuditoria> historico(Integer solicitacaoId) {
        return logAuditoriaRepository.findByEntidadeAfetadaAndRegistroIdOrderByDataHoraAscIdAsc(HISTORICO, solicitacaoId);
    }

    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void registrarLog(Integer usuarioId, String acao, String entidade, String detalhes, String ipOrigem) {
        LogAuditoria auditoria = new LogAuditoria();
        if (usuarioId != null) {
            Usuario usuario = usuarioRepository.findById(usuarioId).orElse(null);
            auditoria.setUsuario(usuario);
        }
        auditoria.setAcao(acao);
        auditoria.setEntidadeAfetada(entidade);
        auditoria.setDetalhes(detalhes);
        auditoria.setIpOrigem(ipOrigem);
        auditoria.setDataHora(LocalDateTime.now());
        logAuditoriaRepository.save(auditoria);
    }

    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void registrarAcessoNegado(Integer usuarioId, String ipOrigem, String rota) {
        registrarLog(usuarioId, "ACESSO_NEGADO", "ROTA", "Acesso negado à rota: " + rota, ipOrigem);
    }
}
