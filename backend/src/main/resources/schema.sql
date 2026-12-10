-- Conteúdo dos anexos: fica no banco porque o disco da hospedagem é temporário.
CREATE TABLE IF NOT EXISTS documento_conteudo (
    documento_id INTEGER PRIMARY KEY REFERENCES documento_anexo (id) ON DELETE CASCADE,
    conteudo     BYTEA NOT NULL
);
