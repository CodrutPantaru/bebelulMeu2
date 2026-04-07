import 'package:bebelul_meu_mobile/app/app_scope.dart';
import 'package:bebelul_meu_mobile/core/theme/app_theme.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

class BackupPage extends StatefulWidget {
  const BackupPage({
    super.key,
    required this.onReload,
  });

  final Future<void> Function() onReload;

  @override
  State<BackupPage> createState() => _BackupPageState();
}

class _BackupPageState extends State<BackupPage> {
  bool _isExporting = false;
  bool _isImporting = false;
  final TextEditingController _importController = TextEditingController();
  String? _exportedJson;

  @override
  void dispose() {
    _importController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final controller = AppScope.of(context);
    final palette = context.dashboardPalette;

    return Scaffold(
      backgroundColor: Colors.transparent,
      appBar: AppBar(
        title: const Text('Backup'),
        backgroundColor: palette.surface,
        foregroundColor: palette.textPrimary,
        elevation: 0,
      ),
      body: Container(
        decoration: BoxDecoration(
          gradient: LinearGradient(
            colors: palette.backgroundGradient,
            begin: Alignment.topLeft,
            end: Alignment.bottomRight,
          ),
        ),
        child: ListView(
          padding: const EdgeInsets.fromLTRB(20, 16, 20, 28),
          children: [
            _SectionCard(
              title: 'Google Drive',
              icon: Icons.cloud_sync_rounded,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    controller.isDriveAuthenticated
                        ? 'Conectat la Google Drive.'
                        : 'Conecteaza Google Drive pentru sync in cloud.',
                    style: TextStyle(
                      fontSize: 13,
                      fontWeight: FontWeight.w600,
                      color: palette.textSecondary,
                    ),
                  ),
                  if (controller.lastDriveSyncAt != null) ...[
                    const SizedBox(height: 8),
                    Text(
                      'Ultimul sync: ${_formatDateTime(controller.lastDriveSyncAt!)}',
                      style: TextStyle(
                        fontSize: 12,
                        fontWeight: FontWeight.w700,
                        color: palette.textSecondary,
                      ),
                    ),
                  ],
                  if ((controller.driveError ?? '').isNotEmpty) ...[
                    const SizedBox(height: 8),
                    Text(
                      controller.driveError!,
                      style: const TextStyle(
                        fontSize: 12,
                        fontWeight: FontWeight.w700,
                        color: Colors.red,
                      ),
                    ),
                  ],
                  const SizedBox(height: 14),
                  Wrap(
                    spacing: 8,
                    runSpacing: 8,
                    children: [
                      FilledButton.icon(
                        onPressed: controller.isDriveBusy
                            ? null
                            : () async {
                                final ok = await controller.signInToDrive();
                                _showMessage(
                                  ok
                                      ? 'Google Drive conectat.'
                                      : 'Autentificarea Google a esuat.',
                                );
                                if (mounted) {
                                  setState(() {});
                                }
                              },
                        icon: const Icon(Icons.login_rounded),
                        label: const Text('Conecteaza'),
                      ),
                      OutlinedButton.icon(
                        onPressed: !controller.isDriveAuthenticated ||
                                controller.isDriveBusy
                            ? null
                            : () async {
                                final ok =
                                    await controller.uploadBackupToDrive();
                                _showMessage(
                                  ok
                                      ? 'Backup-ul a fost urcat in Drive.'
                                      : 'Upload-ul in Drive a esuat.',
                                );
                                if (mounted) {
                                  setState(() {});
                                }
                              },
                        icon: const Icon(Icons.cloud_upload_rounded),
                        label: const Text('Upload'),
                      ),
                      OutlinedButton.icon(
                        onPressed: !controller.isDriveAuthenticated ||
                                controller.isDriveBusy
                            ? null
                            : () async {
                                final ok =
                                    await controller.restoreBackupFromDrive();
                                if (ok) {
                                  await widget.onReload();
                                }
                                _showMessage(
                                  ok
                                      ? 'Backup-ul din Drive a fost restaurat.'
                                      : 'Restore-ul din Drive a esuat.',
                                );
                                if (mounted) {
                                  setState(() {});
                                }
                              },
                        icon: const Icon(Icons.cloud_download_rounded),
                        label: const Text('Restore'),
                      ),
                      TextButton.icon(
                        onPressed: !controller.isDriveAuthenticated ||
                                controller.isDriveBusy
                            ? null
                            : () async {
                                await controller.signOutFromDrive();
                                _showMessage('Google Drive deconectat.');
                                if (mounted) {
                                  setState(() {});
                                }
                              },
                        icon: const Icon(Icons.logout_rounded),
                        label: const Text('Deconecteaza'),
                      ),
                    ],
                  ),
                  const SizedBox(height: 8),
                  Text(
                    'Nota: pentru Android, Google Cloud trebuie sa aiba configurat un client OAuth pentru package-ul aplicatiei si SHA-1-ul debug/release.',
                    style: TextStyle(
                      fontSize: 11,
                      fontWeight: FontWeight.w600,
                      color: palette.textSecondary,
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 18),
            _SectionCard(
              title: 'Export JSON',
              icon: Icons.upload_file_rounded,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    'Genereaza un snapshot al datelor locale pe care il poti copia si salva.',
                    style: TextStyle(
                      fontSize: 13,
                      fontWeight: FontWeight.w600,
                      color: palette.textSecondary,
                    ),
                  ),
                  const SizedBox(height: 14),
                  SizedBox(
                    width: double.infinity,
                    child: FilledButton.icon(
                      onPressed: _isExporting
                          ? null
                          : () async {
                              setState(() => _isExporting = true);
                              final json = await controller.exportBackupJson();
                              if (!mounted) {
                                return;
                              }
                              setState(() {
                                _exportedJson = json;
                                _isExporting = false;
                              });
                            },
                      icon: const Icon(Icons.file_download_rounded),
                      label: Text(_isExporting
                          ? 'Se genereaza...'
                          : 'Genereaza backup'),
                    ),
                  ),
                  if (_exportedJson != null) ...[
                    const SizedBox(height: 14),
                    TextField(
                      controller: TextEditingController(text: _exportedJson),
                      readOnly: true,
                      minLines: 8,
                      maxLines: 12,
                      decoration: const InputDecoration(
                        border: OutlineInputBorder(),
                      ),
                    ),
                    const SizedBox(height: 10),
                    OutlinedButton.icon(
                      onPressed: () async {
                        await Clipboard.setData(
                          ClipboardData(text: _exportedJson!),
                        );
                        _showMessage('Backup-ul a fost copiat.');
                      },
                      icon: const Icon(Icons.copy_rounded),
                      label: const Text('Copiaza JSON'),
                    ),
                  ],
                ],
              ),
            ),
            const SizedBox(height: 18),
            _SectionCard(
              title: 'Import JSON',
              icon: Icons.download_rounded,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    'Lipește un backup generat anterior și suprascrie datele locale.',
                    style: TextStyle(
                      fontSize: 13,
                      fontWeight: FontWeight.w600,
                      color: palette.textSecondary,
                    ),
                  ),
                  const SizedBox(height: 14),
                  TextField(
                    controller: _importController,
                    minLines: 8,
                    maxLines: 12,
                    decoration: const InputDecoration(
                      hintText: 'Lipeste aici JSON-ul de backup',
                      border: OutlineInputBorder(),
                    ),
                  ),
                  const SizedBox(height: 12),
                  SizedBox(
                    width: double.infinity,
                    child: FilledButton.tonalIcon(
                      onPressed: _isImporting
                          ? null
                          : () async {
                              final raw = _importController.text.trim();
                              if (raw.isEmpty) {
                                return;
                              }
                              setState(() => _isImporting = true);
                              try {
                                await controller.importBackupJson(raw);
                                await widget.onReload();
                                _showMessage('Backup-ul a fost importat.');
                              } catch (_) {
                                _showMessage('JSON invalid pentru import.');
                              } finally {
                                if (mounted) {
                                  setState(() => _isImporting = false);
                                }
                              }
                            },
                      icon: const Icon(Icons.restore_rounded),
                      label: Text(
                          _isImporting ? 'Se importa...' : 'Importa backup'),
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }

  void _showMessage(String message) {
    if (!mounted) {
      return;
    }
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(content: Text(message)),
    );
  }

  String _formatDateTime(DateTime value) {
    final day = value.day.toString().padLeft(2, '0');
    final month = value.month.toString().padLeft(2, '0');
    final hour = value.hour.toString().padLeft(2, '0');
    final minute = value.minute.toString().padLeft(2, '0');
    return '$day.$month.${value.year} $hour:$minute';
  }
}

class _SectionCard extends StatelessWidget {
  const _SectionCard({
    required this.title,
    required this.icon,
    required this.child,
  });

  final String title;
  final IconData icon;
  final Widget child;

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;
    return Container(
      decoration: BoxDecoration(
        color: palette.surface,
        borderRadius: BorderRadius.circular(24),
        border: Border.all(color: palette.surfaceBorder),
        boxShadow: [
          BoxShadow(
            color: palette.surfaceShadow.withValues(alpha: 0.7),
            blurRadius: 14,
            offset: const Offset(0, 8),
          ),
        ],
      ),
      padding: const EdgeInsets.all(18),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Icon(icon, color: palette.primary),
              const SizedBox(width: 10),
              Text(
                title,
                style: TextStyle(
                  fontSize: 18,
                  fontWeight: FontWeight.w900,
                  color: palette.textPrimary,
                ),
              ),
            ],
          ),
          const SizedBox(height: 16),
          child,
        ],
      ),
    );
  }
}
