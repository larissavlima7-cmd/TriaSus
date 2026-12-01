package br.gov.sp.americana.triasus.dto;

import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;

public record PacienteAssistidoDTO(
        @NotBlank @Size(max = 150) String nome,
        @NotBlank String documento,
        @NotNull LocalDate nascimento,
        @NotBlank @Size(max = 20) String telefone,
        @NotNull @AssertTrue(message = "O contato precisa ser confirmado com o cidadão.") Boolean contatoValidado
) {}
