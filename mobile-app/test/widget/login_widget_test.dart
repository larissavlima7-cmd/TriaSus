import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:go_router/go_router.dart';
import 'package:provider/provider.dart';
import 'package:triasus_app/models/models.dart';
import 'package:triasus_app/core/theme.dart';
import 'package:triasus_app/screens/login/login_screen.dart';
import 'package:triasus_app/services/auth_service.dart';
import 'package:triasus_app/services/auth_service_impl.dart';

const _demoContactOtpEnabled = bool.fromEnvironment(
  'TRIASUS_DEMO_CONTACT_OTP',
  defaultValue: false,
);

void main() {
  Widget createTestWidget({IAuthService? authService}) {
    return MultiProvider(
      providers: [
        Provider<IAuthService>(create: (_) => authService ?? MockAuthService()),
      ],
      child: MaterialApp.router(
        theme: AppTheme.lightTheme,
        routerConfig: GoRouter(
          initialLocation: '/login',
          routes: [
            GoRoute(path: '/login', builder: (_, _) => const LoginScreen()),
            GoRoute(
              path: '/inicio',
              builder: (_, _) =>
                  const Scaffold(body: Center(child: Text('Início local'))),
            ),
          ],
        ),
      ),
    );
  }

  Future<void> loginWithUnvalidatedContact(WidgetTester tester) async {
    await tester.pumpWidget(
      createTestWidget(authService: _TrackingAuthService()),
    );
    await tester.pumpAndSettle();
    await tester.enterText(find.byType(TextFormField).at(0), '39053344705');
    await tester.enterText(find.byType(TextFormField).at(1), '14/03/1958');

    final entrarFinder = find.text('Entrar');
    await tester.ensureVisible(entrarFinder);
    await tester.pumpAndSettle();
    await tester.tap(entrarFinder);
    await tester.pump(const Duration(milliseconds: 650));
    await tester.pump(const Duration(milliseconds: 350));
  }

  group('Widget Tests: Tela de Login do Cidadão', () {
    testWidgets('Deve renderizar os componentes de identificação e cabeçalho', (
      tester,
    ) async {
      await tester.pumpWidget(createTestWidget());
      await tester.pumpAndSettle();

      expect(find.text('Entrar na sua conta'), findsOneWidget);
      expect(find.text('CPF'), findsOneWidget);
      expect(find.text('Cartão SUS'), findsOneWidget);
      expect(find.text('Número do CPF'), findsOneWidget);
      expect(find.text('Data de Nascimento'), findsOneWidget);
      expect(find.text('Entrar'), findsOneWidget);
      expect(find.text('Entrar com gov.br'), findsOneWidget);
      expect(find.text('em breve'), findsOneWidget);
    });

    testWidgets('Deve alternar entre CPF e Cartão SUS mudando os textos', (
      tester,
    ) async {
      await tester.pumpWidget(createTestWidget());
      await tester.pumpAndSettle();

      // Clica na aba Cartão SUS
      await tester.tap(find.text('Cartão SUS'));
      await tester.pumpAndSettle();

      expect(find.text('Número do Cartão SUS (15 dígitos)'), findsOneWidget);
    });

    testWidgets('Deve bloquear envio e exibir validação com campos vazios', (
      tester,
    ) async {
      await tester.pumpWidget(createTestWidget());
      await tester.pumpAndSettle();

      // Tenta clicar em entrar com campos em branco
      final entrarFinder = find.text('Entrar');
      await tester.ensureVisible(entrarFinder);
      await tester.pumpAndSettle();
      await tester.tap(entrarFinder);
      await tester.pump(const Duration(milliseconds: 650));
      await tester.pump(const Duration(milliseconds: 350));

      expect(find.text('Informe o seu CPF.'), findsOneWidget);
      expect(find.text('Informe sua data de nascimento.'), findsOneWidget);
    });

    if (_demoContactOtpEnabled) {
      testWidgets('código incorreto exibe erro e não continua', (tester) async {
        final authService = _TrackingAuthService();
        await tester.pumpWidget(createTestWidget(authService: authService));
        await tester.pumpAndSettle();
        await tester.enterText(find.byType(TextFormField).at(0), '39053344705');
        await tester.enterText(find.byType(TextFormField).at(1), '14/03/1958');
        final entrarFinder = find.text('Entrar');
        await tester.ensureVisible(entrarFinder);
        await tester.pumpAndSettle();
        await tester.tap(entrarFinder);
        await tester.pump(const Duration(milliseconds: 650));
        await tester.pump(const Duration(milliseconds: 350));

        expect(
          find.text('Código demonstrativo (fictício): 123456'),
          findsOneWidget,
        );
        await tester.enterText(
          find.byKey(const Key('demo-contact-otp-input')),
          '000000',
        );
        await tester.tap(find.text('Confirmar código'));
        await tester.pump();

        expect(find.text('Código incorreto. Tente novamente.'), findsOneWidget);
        expect(find.text('Início local'), findsNothing);
        expect(authService.validarContatoCalls, 0);
      });

      testWidgets(
        'código correto continua localmente com aviso demonstrativo',
        (tester) async {
          final authService = _TrackingAuthService();
          await tester.pumpWidget(createTestWidget(authService: authService));
          await tester.pumpAndSettle();
          await tester.enterText(
            find.byType(TextFormField).at(0),
            '39053344705',
          );
          await tester.enterText(
            find.byType(TextFormField).at(1),
            '14/03/1958',
          );
          final entrarFinder = find.text('Entrar');
          await tester.ensureVisible(entrarFinder);
          await tester.pumpAndSettle();
          await tester.tap(entrarFinder);
          await tester.pump(const Duration(milliseconds: 650));
          await tester.pump(const Duration(milliseconds: 350));

          expect(
            find.text('Código demonstrativo (fictício): 123456'),
            findsOneWidget,
          );
          await tester.enterText(
            find.byKey(const Key('demo-contact-otp-input')),
            '123456',
          );
          await tester.tap(find.text('Confirmar código'));
          await tester.pump(const Duration(milliseconds: 350));
          await tester.pumpAndSettle();

          expect(find.text('Início local'), findsOneWidget);
          expect(
            find.text('Demonstração local: contato não validado no servidor.'),
            findsOneWidget,
          );
          expect(authService.validarContatoCalls, 0);
        },
      );
    } else {
      testWidgets('sem flag não exibe nem aceita código demonstrativo', (
        tester,
      ) async {
        await loginWithUnvalidatedContact(tester);

        expect(find.text('Confirme seu WhatsApp'), findsOneWidget);
        expect(find.text('Confirmar e Continuar'), findsOneWidget);
        expect(
          find.text('Código demonstrativo (fictício): 123456'),
          findsNothing,
        );
        expect(find.byKey(const Key('demo-contact-otp-input')), findsNothing);
      });
    }
  });
}

class _TrackingAuthService implements IAuthService {
  int validarContatoCalls = 0;

  @override
  Future<AuthResult> loginCidadao({
    required String cpfOuCns,
    required String dataNascimento,
    String? senha,
  }) async {
    return const AuthResult(
      token: 'test-token',
      tipo: 'Bearer',
      usuarioId: 3,
      nome: 'Pessoa de teste',
      email: 'teste@example.local',
      papeis: ['CIDADAO'],
      pacienteId: 1,
      contatoValidado: false,
      telefone: '19999990000',
    );
  }

  @override
  Future<void> validarContato({required String telefone}) async {
    validarContatoCalls++;
  }

  @override
  Future<bool> isAuthenticated() async => false;

  @override
  Future<void> logout() async {}
}
