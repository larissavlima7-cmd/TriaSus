package br.gov.sp.americana.triasus.service;

import br.gov.sp.americana.triasus.dto.DocumentoAnexoResumoDTO;
import br.gov.sp.americana.triasus.exception.RecursoNaoEncontradoException;
import br.gov.sp.americana.triasus.exception.RegraNegocioException;
import br.gov.sp.americana.triasus.model.*;
import br.gov.sp.americana.triasus.repository.ChecklistProtocoloRepository;
import br.gov.sp.americana.triasus.repository.DocumentoAnexoRepository;
import br.gov.sp.americana.triasus.repository.SolicitacaoRepository;
import br.gov.sp.americana.triasus.security.UsuarioAutenticado;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Service
public class DocumentoService {

    private static final long MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB

    private final DocumentoAnexoRepository documentoAnexoRepository;
    private final SolicitacaoRepository solicitacaoRepository;
    private final ChecklistProtocoloRepository checklistProtocoloRepository;
    private final SolicitacaoService solicitacaoService;
    private final AuditoriaService auditoriaService;
    private final JdbcTemplate jdbcTemplate;

    public DocumentoService(
            DocumentoAnexoRepository documentoAnexoRepository,
            SolicitacaoRepository solicitacaoRepository,
            ChecklistProtocoloRepository checklistProtocoloRepository,
            SolicitacaoService solicitacaoService,
            AuditoriaService auditoriaService,
            JdbcTemplate jdbcTemplate
    ) {
        this.documentoAnexoRepository = documentoAnexoRepository;
        this.solicitacaoRepository = solicitacaoRepository;
        this.checklistProtocoloRepository = checklistProtocoloRepository;
        this.solicitacaoService = solicitacaoService;
        this.auditoriaService = auditoriaService;
        this.jdbcTemplate = jdbcTemplate;
    }

    @Transactional
    public DocumentoAnexoResumoDTO uploadDocumento(
            Integer solicitacaoId,
            Integer itemChecklistId,
            MultipartFile file,
            UsuarioAutenticado autenticado,
            String ipOrigem
    ) {
        if (file == null || file.isEmpty()) {
            throw new RegraNegocioException("Arquivo de anexo é obrigatório.");
        }

        if (file.getSize() > MAX_FILE_SIZE) {
            throw new RegraNegocioException("Arquivo excede o limite máximo permitido de 5 MB.");
        }

        Solicitacao solicitacao = solicitacaoRepository.findById(solicitacaoId)
                .orElseThrow(() -> new RecursoNaoEncontradoException("Solicitação não encontrada."));

        solicitacaoService.validarAcesso(solicitacao, autenticado, ipOrigem, "POST /api/solicitacoes/" + solicitacaoId + "/documentos");

        exigirNaoLiberada(solicitacao);

        ChecklistProtocolo itemChecklist = checklistProtocoloRepository.findById(itemChecklistId)
                .orElseThrow(() -> new RecursoNaoEncontradoException("Item de checklist não encontrado."));

        if (!itemChecklist.getEspecialidade().getId().equals(solicitacao.getEspecialidade().getId())) {
            throw new RegraNegocioException("O item de checklist informado não pertence à especialidade da solicitação.");
        }

        String mimeReal = detectarMimeReal(file);
        if (mimeReal == null) {
            throw new RegraNegocioException("Formato de arquivo não suportado. Envie apenas JPG, PNG ou PDF.");
        }

        String extensao = switch (mimeReal) {
            case "image/jpeg" -> ".jpg";
            case "image/png" -> ".png";
            case "application/pdf" -> ".pdf";
            default -> "";
        };

        byte[] conteudo;
        try {
            conteudo = file.getBytes();
        } catch (IOException e) {
            throw new IllegalStateException("Falha ao ler o arquivo enviado.", e);
        }

        // Identificador lógico: o conteúdo fica na tabela documento_conteudo.
        String referencia = "db/" + UUID.randomUUID() + extensao;

        Optional<DocumentoAnexo> anexoExistente = documentoAnexoRepository.findBySolicitacaoIdAndItemChecklistId(solicitacaoId, itemChecklistId);
        DocumentoAnexo anexo;

        if (anexoExistente.isPresent()) {
            anexo = anexoExistente.get();
            try {
                Path antigo = Paths.get(anexo.getUrlArquivo());
                Files.deleteIfExists(antigo);
            } catch (Exception ignored) {}

            anexo.setNomeArquivoOriginal(file.getOriginalFilename());
            anexo.setUrlArquivo(referencia);
            anexo.setTipoMime(mimeReal);
            anexo.setTamanhoBytes(file.getSize());
            anexo.setStatusValidacao(StatusValidacao.PENDENTE);
            anexo.setMotivoRejeicao(null);
            anexo.setEnviadoEm(LocalDateTime.now());
        } else {
            anexo = new DocumentoAnexo();
            anexo.setSolicitacao(solicitacao);
            anexo.setItemChecklist(itemChecklist);
            anexo.setNomeArquivoOriginal(file.getOriginalFilename());
            anexo.setUrlArquivo(referencia);
            anexo.setTipoMime(mimeReal);
            anexo.setTamanhoBytes(file.getSize());
            anexo.setStatusValidacao(StatusValidacao.PENDENTE);
            anexo.setEnviadoEm(LocalDateTime.now());
        }

        anexo = documentoAnexoRepository.save(anexo);
        jdbcTemplate.update(
                "INSERT INTO documento_conteudo (documento_id, conteudo) VALUES (?, ?) "
                        + "ON CONFLICT (documento_id) DO UPDATE SET conteudo = EXCLUDED.conteudo",
                anexo.getId(), conteudo);

        // Só volta para a UBS quando não resta nenhum documento rejeitado.
        if (solicitacao.getStatus() == SolicitacaoStatus.PENDENCIA_DOCUMENTAL
                && documentoAnexoRepository.findBySolicitacaoId(solicitacaoId).stream()
                        .noneMatch(a -> a.getStatusValidacao() == StatusValidacao.REJEITADO)) {
            solicitacao.setStatus(SolicitacaoStatus.EM_CONFERENCIA_UBS);
            solicitacaoRepository.save(solicitacao);
            auditoriaService.registrarHistorico(autenticado.getUsuarioId(), solicitacaoId, solicitacao.getStatus().name(),
                    "Documento reenviado: " + itemChecklist.getNomeDocumento(), ipOrigem);
        }

        return new DocumentoAnexoResumoDTO(
                anexo.getId(),
                itemChecklist.getId(),
                itemChecklist.getNomeDocumento(),
                anexo.getNomeArquivoOriginal(),
                anexo.getTipoMime(),
                anexo.getTamanhoBytes(),
                anexo.getStatusValidacao(),
                anexo.getMotivoRejeicao(),
                anexo.getEnviadoEm()
        );
    }

    @Transactional
    public void removerDocumento(Integer solicitacaoId, Integer documentoId, UsuarioAutenticado autenticado, String ipOrigem) {
        DocumentoAnexo anexo = documentoAnexoRepository.findById(documentoId)
                .filter(a -> a.getSolicitacao().getId().equals(solicitacaoId))
                .orElseThrow(() -> new RecursoNaoEncontradoException("Documento não encontrado."));
        Solicitacao solicitacao = anexo.getSolicitacao();
        solicitacaoService.validarAcesso(solicitacao, autenticado, ipOrigem,
                "DELETE /api/solicitacoes/" + solicitacaoId + "/documentos/" + documentoId);
        if (solicitacao.getStatus() != SolicitacaoStatus.RASCUNHO) {
            throw new RegraNegocioException("Só é possível remover documentos antes do envio para a UBS.");
        }
        documentoAnexoRepository.delete(anexo);
    }

    private void exigirNaoLiberada(Solicitacao solicitacao) {
        if (solicitacao.getStatus() == SolicitacaoStatus.APTO_REGULACAO) {
            throw new RegraNegocioException("Solicitação já liberada para regulação: os documentos não podem ser alterados.");
        }
    }

    @Transactional(readOnly = true)
    public DownloadArquivo baixarDocumento(Integer documentoId, UsuarioAutenticado autenticado, String ipOrigem) {
        DocumentoAnexo anexo = documentoAnexoRepository.findById(documentoId)
                .orElseThrow(() -> new RecursoNaoEncontradoException("Documento não encontrado."));

        Solicitacao solicitacao = anexo.getSolicitacao();
        solicitacaoService.validarAcesso(solicitacao, autenticado, ipOrigem, "GET /api/documentos/" + documentoId);

        try {
            auditoriaService.registrarLog(
                    autenticado.getUsuarioId(),
                    "VISUALIZAR",
                    "documento_anexo",
                    "Visualização clínica do anexo id=" + documentoId + " (" + anexo.getNomeArquivoOriginal() + ")",
                    ipOrigem
            );
        } catch (Exception ignored) {}

        Resource resource = carregarConteudo(anexo);
        try {
            return new DownloadArquivo(resource, anexo.getTipoMime(), anexo.getNomeArquivoOriginal(), resource.contentLength());
        } catch (IOException e) {
            throw new IllegalStateException("Erro ao carregar o arquivo.", e);
        }
    }

    private Resource carregarConteudo(DocumentoAnexo anexo) {
        List<byte[]> conteudo = jdbcTemplate.queryForList(
                "SELECT conteudo FROM documento_conteudo WHERE documento_id = ?", byte[].class, anexo.getId());
        if (!conteudo.isEmpty()) {
            return new ByteArrayResource(conteudo.get(0));
        }

        // Anexos antigos, gravados em disco antes da tabela documento_conteudo.
        Path antigo = Paths.get(anexo.getUrlArquivo());
        if (Files.isReadable(antigo)) {
            return new FileSystemResource(antigo);
        }
        throw new RecursoNaoEncontradoException("Arquivo não encontrado no servidor. Solicite o reenvio do documento.");
    }

    private String detectarMimeReal(MultipartFile file) {
        try (InputStream is = file.getInputStream()) {
            byte[] header = new byte[8];
            int read = is.read(header);
            if (read < 4) return null;

            // PDF: %PDF (0x25 0x50 0x44 0x46)
            if (header[0] == 0x25 && header[1] == 0x50 && header[2] == 0x44 && header[3] == 0x46) {
                return "application/pdf";
            }

            // PNG: 89 50 4E 47 0D 0A 1A 0A
            if ((header[0] & 0xFF) == 0x89 && header[1] == 0x50 && header[2] == 0x4E && header[3] == 0x47) {
                return "image/png";
            }

            // JPEG: FF D8 FF
            if ((header[0] & 0xFF) == 0xFF && (header[1] & 0xFF) == 0xD8 && (header[2] & 0xFF) == 0xFF) {
                return "image/jpeg";
            }

            return null;
        } catch (IOException e) {
            return null;
        }
    }

    public record DownloadArquivo(Resource resource, String mimeType, String nomeOriginal, Long tamanho) {}
}
