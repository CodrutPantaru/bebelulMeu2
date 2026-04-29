import 'package:bebelul_meu_mobile/core/theme/app_theme.dart';
import 'package:bebelul_meu_mobile/features/dashboard/presentation/dashboard_shell_widgets.dart';
import 'package:flutter/material.dart';

class ResetPasswordPage extends StatefulWidget {
  const ResetPasswordPage({super.key});

  @override
  State<ResetPasswordPage> createState() => _ResetPasswordPageState();
}

class _ResetPasswordPageState extends State<ResetPasswordPage> {
  final _passwordController = TextEditingController();
  final _confirmController = TextEditingController();

  @override
  void dispose() {
    _passwordController.dispose();
    _confirmController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;
    final password = _passwordController.text;
    final checks = [
      ('Minim 12 caractere', password.length >= 12),
      ('Litera mica', RegExp('[a-z]').hasMatch(password)),
      ('Litera mare', RegExp('[A-Z]').hasMatch(password)),
      ('Cifra', RegExp('[0-9]').hasMatch(password)),
    ];

    return FeaturePageScaffold(
      title: 'Reset password',
      subtitle: 'Validare locala identica flowului Angular.',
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
              controller: _passwordController,
              obscureText: true,
              onChanged: (_) => setState(() {}),
              decoration: const InputDecoration(
                labelText: 'Parola noua',
                border: OutlineInputBorder(),
              ),
            ),
            const SizedBox(height: 12),
            TextField(
              controller: _confirmController,
              obscureText: true,
              onChanged: (_) => setState(() {}),
              decoration: const InputDecoration(
                labelText: 'Confirma parola',
                border: OutlineInputBorder(),
              ),
            ),
            const SizedBox(height: 12),
            for (final check in checks)
              Row(
                children: [
                  Icon(
                    check.$2
                        ? Icons.check_circle_rounded
                        : Icons.radio_button_unchecked_rounded,
                    size: 18,
                    color: check.$2 ? palette.success : palette.textSecondary,
                  ),
                  const SizedBox(width: 8),
                  Text(
                    check.$1,
                    style: TextStyle(
                      fontWeight: FontWeight.w700,
                      color: palette.textSecondary,
                    ),
                  ),
                ],
              ),
            const SizedBox(height: 16),
            FilledButton(
              onPressed: checks.every((item) => item.$2) &&
                      _passwordController.text == _confirmController.text
                  ? () {
                      ScaffoldMessenger.of(context).showSnackBar(
                        const SnackBar(
                          content: Text('Parola trece validarile locale.'),
                        ),
                      );
                    }
                  : null,
              child: const Text('Salveaza parola'),
            ),
          ],
        ),
      ),
    );
  }
}
