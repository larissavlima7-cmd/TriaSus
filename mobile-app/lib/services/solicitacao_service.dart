import 'dart:typed_data';
import '../models/models.dart';

abstract class ISolicitacaoService {
  Future<List<SolicitacaoModel>> getMinhasSolicitacoes();
  Future<SolicitacaoModel> getSolicitacaoById(int id);
  Future<SolicitacaoModel> criarSolicitacao({
    required int especialidadeId,
    required String queixaRelatada,
    required String tempoEvolucao,
    String? telefoneContato,
    SinaisVitaisDomiciliares? sinaisDomiciliares,
  });
  Future<DocumentoAnexoModel> uploadDocumento({
    required int solicitacaoId,
    required int itemChecklistId,
    required String filePath,
    // No navegador (web) não há caminho de arquivo: os bytes vêm aqui e
    // `filePath` é usado apenas como nome do arquivo.
    Uint8List? bytes,
    void Function(int sent, int total)? onProgress,
  });
  Future<void> removerDocumento({
    required int solicitacaoId,
    required int documentoId,
  });
  Future<void> reenviarDocumentoPendencia({
    required int solicitacaoId,
    required int itemChecklistId,
    required String filePath,
    Uint8List? bytes,
  });
  Future<void> submeterSolicitacao(int solicitacaoId);
}
