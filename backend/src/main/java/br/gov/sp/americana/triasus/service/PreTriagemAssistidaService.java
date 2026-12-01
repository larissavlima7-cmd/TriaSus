package br.gov.sp.americana.triasus.service;

import br.gov.sp.americana.triasus.dto.CriarSolicitacaoDTO;
import br.gov.sp.americana.triasus.dto.PacienteAssistidoDTO;
import br.gov.sp.americana.triasus.dto.PacienteDTO;
import br.gov.sp.americana.triasus.dto.SolicitacaoAssistidaDTO;
import br.gov.sp.americana.triasus.dto.SolicitacaoDetalheDTO;
import br.gov.sp.americana.triasus.exception.RecursoNaoEncontradoException;
import br.gov.sp.americana.triasus.exception.RegraNegocioException;
import br.gov.sp.americana.triasus.model.*;
import br.gov.sp.americana.triasus.repository.*;
import br.gov.sp.americana.triasus.security.UsuarioAutenticado;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.time.LocalDateTime;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

@Service
public class PreTriagemAssistidaService {
    private final UsuarioRepository usuarioRepository;
    private final PacienteRepository pacienteRepository;
    private final PapelRepository papelRepository;
    private final UsuarioPapelRepository usuarioPapelRepository;
    private final EspecialidadeRepository especialidadeRepository;
    private final ProfissionalRepository profissionalRepository;
    private final ProfissionalUnidadeRepository profissionalUnidadeRepository;
    private final ChecklistProtocoloRepository checklistRepository;
    private final SolicitacaoService solicitacaoService;
    private final DocumentoService documentoService;

    public PreTriagemAssistidaService(
            UsuarioRepository usuarioRepository,
            PacienteRepository pacienteRepository,
            PapelRepository papelRepository,
            UsuarioPapelRepository usuarioPapelRepository,
            EspecialidadeRepository especialidadeRepository,
            ProfissionalRepository profissionalRepository,
            ProfissionalUnidadeRepository profissionalUnidadeRepository,
            ChecklistProtocoloRepository checklistRepository,
            SolicitacaoService solicitacaoService,
            DocumentoService documentoService
    ) {
        this.usuarioRepository = usuarioRepository;
        this.pacienteRepository = pacienteRepository;
        this.papelRepository = papelRepository;
        this.usuarioPapelRepository = usuarioPapelRepository;
        this.especialidadeRepository = especialidadeRepository;
        this.profissionalRepository = profissionalRepository;
        this.profissionalUnidadeRepository = profissionalUnidadeRepository;
        this.checklistRepository = checklistRepository;
        this.solicitacaoService = solicitacaoService;
        this.documentoService = documentoService;
    }

    @Transactional
    public SolicitacaoDetalheDTO criar(
            PacienteAssistidoDTO dadosPaciente,
            SolicitacaoAssistidaDTO dadosSolicitacao,
            List<MultipartFile> arquivos,
            List<Integer> itensChecklistIds,
            UsuarioAutenticado autenticado,
            String ipOrigem
    ) {
        if (arquivos == null || arquivos.isEmpty() || itensChecklistIds == null
                || arquivos.size() != itensChecklistIds.size()) {
            throw new RegraNegocioException("Associe cada arquivo ao item correspondente do checklist.");
        }

        Especialidade especialidade = especialidadeRepository.findById(dadosSolicitacao.especialidadeId())
                .orElseThrow(() -> new RecursoNaoEncontradoException("Especialidade não encontrada."));
        List<ChecklistProtocolo> checklist = checklistRepository.findByEspecialidadeId(especialidade.getId());
        Set<Integer> idsDoChecklist = checklist.stream().map(ChecklistProtocolo::getId).collect(java.util.stream.Collectors.toSet());
        Set<Integer> idsEnviados = new HashSet<>(itensChecklistIds);

        if (idsEnviados.size() != itensChecklistIds.size() || !idsDoChecklist.containsAll(idsEnviados)) {
            throw new RegraNegocioException("Os documentos devem corresponder a itens diferentes do protocolo selecionado.");
        }
        Set<Integer> idsObrigatorios = checklist.stream()
                .filter(ChecklistProtocolo::getObrigatorio)
                .map(ChecklistProtocolo::getId)
                .collect(java.util.stream.Collectors.toSet());
        if (!idsEnviados.containsAll(idsObrigatorios)) {
            throw new RegraNegocioException("Anexe todos os documentos obrigatórios do protocolo.");
        }

        UnidadeUbs unidade = buscarUnidadeDoUsuario(autenticado);
        Paciente paciente = localizarOuCriarPaciente(dadosPaciente, unidade);
        SolicitacaoDetalheDTO criada = solicitacaoService.criar(
                new CriarSolicitacaoDTO(especialidade.getId(), paciente.getId(), dadosSolicitacao.queixa(), dadosSolicitacao.tempo()),
                autenticado,
                ipOrigem
        );

        for (int i = 0; i < arquivos.size(); i++) {
            documentoService.uploadDocumento(criada.id(), itensChecklistIds.get(i), arquivos.get(i), autenticado, ipOrigem);
        }
        return solicitacaoService.enviarParaConferencia(criada.id(), autenticado, ipOrigem);
    }

    @Transactional(readOnly = true)
    public List<PacienteDTO> buscarPacientes(String termo, UsuarioAutenticado autenticado) {
        Profissional profissional = buscarProfissional(autenticado);
        List<Integer> unidadesIds = profissionalUnidadeRepository.findByProfissionalId(profissional.getId()).stream()
                .map(vinculo -> vinculo.getUnidade().getId())
                .toList();
        if (unidadesIds.isEmpty()) return List.of();

        String documento = termo.replaceAll("\\D", "");
        return pacienteRepository.buscarParaAtendimentoAssistido(unidadesIds, termo.trim(), documento).stream()
                .map(paciente -> new PacienteDTO(
                        paciente.getId(),
                        paciente.getUsuario().getId(),
                        paciente.getUsuario().getNome(),
                        paciente.getUsuario().getCpf(),
                        paciente.getCartaoSus(),
                        paciente.getDataNascimento(),
                        paciente.getTelefone(),
                        paciente.getContatoValidado(),
                        paciente.getUnidadeReferencia().getId(),
                        paciente.getUnidadeReferencia().getNome()
                ))
                .toList();
    }

    private Paciente localizarOuCriarPaciente(PacienteAssistidoDTO dados, UnidadeUbs unidade) {
        String documento = dados.documento().replaceAll("\\D", "");
        Paciente existente = null;
        if (documento.length() == 11) {
            existente = usuarioRepository.findByCpf(documento)
                    .flatMap(usuario -> pacienteRepository.findByUsuarioId(usuario.getId()))
                    .orElse(null);
        } else if (documento.length() == 15) {
            existente = pacienteRepository.findByCartaoSus(documento).orElse(null);
        } else {
            throw new RegraNegocioException("Informe um CPF com 11 dígitos ou CNS com 15 dígitos.");
        }

        if (existente != null) {
            if (!existente.getDataNascimento().equals(dados.nascimento())) {
                throw new RegraNegocioException("A data de nascimento não corresponde ao cadastro localizado.");
            }
            if (existente.getUnidadeReferencia() != null
                    && !existente.getUnidadeReferencia().getId().equals(unidade.getId())) {
                throw new RegraNegocioException("O cidadão está vinculado a outra UBS de referência.");
            }
            existente.setUnidadeReferencia(unidade);
            existente.setTelefone(dados.telefone().replaceAll("\\D", ""));
            existente.setContatoValidado(Boolean.TRUE.equals(dados.contatoValidado()));
            return pacienteRepository.save(existente);
        }

        if (documento.length() != 11 || !cpfValido(documento)) {
            throw new RegraNegocioException("Para cadastrar um novo cidadão, informe um CPF válido. O CNS pode ser usado para localizar um cadastro existente.");
        }

        Usuario usuario = new Usuario();
        usuario.setNome(dados.nome().trim());
        usuario.setCpf(documento);
        usuario.setSenhaHash(null);
        usuario.setAtivo(true);
        usuario.setCriadoEm(LocalDateTime.now());
        usuario = usuarioRepository.saveAndFlush(usuario);

        Papel papelCidadao = papelRepository.findByNome(PapelNome.CIDADAO)
                .orElseThrow(() -> new RecursoNaoEncontradoException("Perfil de cidadão não configurado."));
        UsuarioPapelId papelId = new UsuarioPapelId();
        papelId.setUsuarioId(usuario.getId());
        papelId.setPapelId(papelCidadao.getId());
        UsuarioPapel usuarioPapel = new UsuarioPapel();
        usuarioPapel.setId(papelId);
        usuarioPapel.setUsuario(usuario);
        usuarioPapel.setPapel(papelCidadao);
        usuarioPapelRepository.save(usuarioPapel);

        Paciente paciente = new Paciente();
        paciente.setUsuario(usuario);
        paciente.setUnidadeReferencia(unidade);
        paciente.setCartaoSus(documento.length() == 15 ? documento : null);
        paciente.setDataNascimento(dados.nascimento());
        paciente.setTelefone(dados.telefone().replaceAll("\\D", ""));
        paciente.setContatoValidado(Boolean.TRUE.equals(dados.contatoValidado()));
        return pacienteRepository.save(paciente);
    }

    private UnidadeUbs buscarUnidadeDoUsuario(UsuarioAutenticado autenticado) {
        Profissional profissional = buscarProfissional(autenticado);
        return profissionalUnidadeRepository.findByProfissionalId(profissional.getId()).stream()
                .map(ProfissionalUnidade::getUnidade)
                .findFirst()
                .orElseThrow(() -> new RegraNegocioException("O usuário não possui uma UBS de atuação configurada."));
    }

    private Profissional buscarProfissional(UsuarioAutenticado autenticado) {
        return (autenticado.getProfissionalId() != null
                ? profissionalRepository.findById(autenticado.getProfissionalId())
                : profissionalRepository.findByUsuarioId(autenticado.getUsuarioId()))
                .orElseThrow(() -> new RegraNegocioException("O usuário não possui uma UBS de atuação configurada."));
    }

    private boolean cpfValido(String cpf) {
        if (cpf.length() != 11 || cpf.chars().distinct().count() == 1) return false;
        int soma = 0;
        for (int i = 0; i < 9; i++) soma += (cpf.charAt(i) - '0') * (10 - i);
        int primeiro = (soma * 10) % 11;
        if (primeiro == 10) primeiro = 0;
        if (primeiro != cpf.charAt(9) - '0') return false;
        soma = 0;
        for (int i = 0; i < 10; i++) soma += (cpf.charAt(i) - '0') * (11 - i);
        int segundo = (soma * 10) % 11;
        if (segundo == 10) segundo = 0;
        return segundo == cpf.charAt(10) - '0';
    }
}
