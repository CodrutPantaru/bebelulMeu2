import 'package:bebelul_meu_mobile/core/theme/app_theme.dart';
import 'package:bebelul_meu_mobile/features/auth/presentation/reset_password_page.dart';
import 'package:bebelul_meu_mobile/features/dashboard/presentation/dashboard_shell_widgets.dart';
import 'package:flutter/material.dart';

class PasswordRecoveryPage extends StatefulWidget {
  const PasswordRecoveryPage({super.key});

  @override
  State<PasswordRecoveryPage> createState() => _PasswordRecoveryPageState();
}

class _PasswordRecoveryPageState extends State<PasswordRecoveryPage> {
  final _emailController = TextEditingController();

  @override
  void dispose() {
    _emailController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;

    return FeaturePageScaffold(
      title: 'Forgot password',
      subtitle: 'Trimite link de resetare cand backend-ul este conectat.',
      maxWidth: 520,
      child: Container(
        padding: const EdgeInsets.all(20),
        decoration: BoxDecoration(
          color: palette.surface,
          borderRadius: BorderRadius.circular(26),
          border: Border.all(color: palette.surfaceBorder),
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            TextField(
              controller: _emailController,
              keyboardType: TextInputType.emailAddress,
              decoration: const InputDecoration(
                labelText: 'Email',
                border: OutlineInputBorder(),
              ),
            ),
            const SizedBox(height: 14),
            FilledButton(
              onPressed: () {
                ScaffoldMessenger.of(context).showSnackBar(
                  SnackBar(
                    content: Text(
                      'Reset request pregatit pentru ${_emailController.text.trim()}.',
                    ),
                  ),
                );
              },
              child: const Text('Trimite link'),
            ),
            const SizedBox(height: 10),
            TextButton(
              onPressed: () => Navigator.of(context).push(
                MaterialPageRoute<void>(
                  builder: (_) => const ResetPasswordPage(),
                ),
              ),
              child: const Text('Am link de resetare'),
            ),
          ],
        ),
      ),
    );
  }
}
