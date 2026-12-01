package br.gov.sp.americana.triasus.controller;

import br.gov.sp.americana.triasus.dto.PacienteAssistidoDTO;
import br.gov.sp.americana.triasus.dto.PacienteDTO;
import br.gov.sp.americana.triasus.dto.SolicitacaoAssistidaDTO;
import br.gov.sp.americana.triasus.dto.SolicitacaoDetalheDTO;
import br.gov.sp.americana.triasus.security.UsuarioAutenticado;
import br.gov.sp.americana.triasus.service.PreTriagemAssistidaService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@RestController
@RequestMapping("/api/ubs")
public class PreTriagemAssistidaController {
    private final PreTriagemAssistidaService service;

    public PreTriagemAssistidaController(PreTriagemAssistidaService service) {
        this.service = service;
    }

    @GetMapping("/pacientes")
    @PreAuthorize("hasAnyRole('RECEPCAO_ACS', 'PROFISSIONAL_SAUDE')")
    public ResponseEntity<List<PacienteDTO>> buscarPacientes(
            @RequestParam String termo,
            UsuarioAutenticado autenticado
    ) {
        return ResponseEntity.ok(service.buscarPacientes(termo, autenticado));
    }

    @PostMapping(value = "/pre-triagem-assistida", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasAnyRole('RECEPCAO_ACS', 'PROFISSIONAL_SAUDE')")
    public ResponseEntity<SolicitacaoDetalheDTO> criar(
            @Valid @RequestPart("paciente") PacienteAssistidoDTO paciente,
            @Valid @RequestPart("solicitacao") SolicitacaoAssistidaDTO solicitacao,
            @RequestParam("documentos") List<MultipartFile> documentos,
            @RequestParam("itemChecklistIds") List<Integer> itemChecklistIds,
            UsuarioAutenticado autenticado,
            HttpServletRequest request
    ) {
        String forwardedFor = request.getHeader("X-Forwarded-For");
        String ipOrigem = forwardedFor == null || forwardedFor.isBlank()
                ? request.getRemoteAddr()
                : forwardedFor.split(",")[0].trim();
        return ResponseEntity.ok(service.criar(
                paciente, solicitacao, documentos, itemChecklistIds, autenticado, ipOrigem));
    }
}
