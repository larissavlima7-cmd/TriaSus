package br.gov.sp.americana.triasus.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record SolicitacaoAssistidaDTO(
        @NotNull Integer especialidadeId,
        @NotBlank @Size(max = 2000) String queixa,
        @Size(max = 50) String tempo
) {}
