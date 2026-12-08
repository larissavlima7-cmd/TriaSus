/// Configurações gerais da aplicação móvel TriaSUS
class AppConfig {
  /// URL base da API REST do backend Spring Boot
  ///
  /// Padrão: Emulador Android com a API rodando na própria máquina
  /// (10.0.2.2 mapeia para o localhost do computador, porta 8081).
  ///
  /// Para usar outra API sem editar o código, passe `--dart-define`:
  /// - API publicada (Render):
  ///   `flutter run --dart-define=API_BASE_URL=https://triasus-api.onrender.com/api`
  /// - Celular físico na mesma rede Wi-Fi:
  ///   `--dart-define=API_BASE_URL=http://192.168.1.100:8081/api`
  static const String baseUrl = String.fromEnvironment(
    'API_BASE_URL',
    defaultValue: 'http://10.0.2.2:8081/api',
  );

  /// Flag para alternar entre dados simulados (mock) e chamadas reais à API REST.
  /// Útil para testes rápidos ou quando o backend não estiver em execução.
  static const bool useMock = false;

  /// Habilita a demonstração local, sem envio de código ou validação no servidor.
  static const bool demoContactOtp = bool.fromEnvironment(
    'TRIASUS_DEMO_CONTACT_OTP',
    defaultValue: false,
  );

  /// Nome do aplicativo
  static const String appTitle = 'TriaSUS Americana';
}
