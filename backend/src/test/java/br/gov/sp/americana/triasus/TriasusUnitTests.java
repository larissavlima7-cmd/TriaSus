package br.gov.sp.americana.triasus;

import br.gov.sp.americana.triasus.dto.AprovarSolicitacaoDTO;
import br.gov.sp.americana.triasus.dto.RegistrarSinalVitalDTO;
import br.gov.sp.americana.triasus.model.OrigemAfericao;
import br.gov.sp.americana.triasus.model.PrioridadeOficial;
import br.gov.sp.americana.triasus.model.SolicitacaoStatus;
import jakarta.validation.Validation;
import jakarta.validation.Validator;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;

import static org.junit.jupiter.api.Assertions.*;

class TriasusUnitTests {

    private final Validator validator = Validation.buildDefaultValidatorFactory().getValidator();

    @Test
    void deveValidarEnumsDoDominio() {
        assertEquals("MEDIA", PrioridadeOficial.MEDIA.name());
        assertEquals("APTO_REGULACAO", SolicitacaoStatus.APTO_REGULACAO.name());
        assertEquals("ACOLHIMENTO_UBS", OrigemAfericao.ACOLHIMENTO_UBS.name());
    }

    @Test
    void deveValidarSinalVitalComFormatoValido() {
        var dto = new RegistrarSinalVitalDTO(
                OrigemAfericao.ACOLHIMENTO_UBS,
                "120x80",
                76,
                new BigDecimal("36.5"),
                98,
                98
        );
        assertTrue(validator.validate(dto).isEmpty());
    }

    @Test
    void deveRejeitarPressaoArterialForaDoPadrao() {
        var dto = new RegistrarSinalVitalDTO(
                OrigemAfericao.ACOLHIMENTO_UBS,
                "120X80",
                76,
                new BigDecimal("36.5"),
                98,
                98
        );
        assertFalse(validator.validate(dto).isEmpty());
    }

    @Test
    void deveExigirPrioridadeOficialNaAprovacao() {
        var dto = new AprovarSolicitacaoDTO(null, "Obs");
        assertFalse(validator.validate(dto).isEmpty());
    }
}
