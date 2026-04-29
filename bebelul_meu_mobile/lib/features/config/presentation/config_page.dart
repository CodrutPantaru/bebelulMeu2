import 'package:bebelul_meu_mobile/app/app_scope.dart';
import 'package:bebelul_meu_mobile/core/theme/app_theme.dart';
import 'package:bebelul_meu_mobile/features/backup/presentation/backup_page.dart';
import 'package:bebelul_meu_mobile/features/config/domain/models/app_preferences.dart';
import 'package:bebelul_meu_mobile/features/dashboard/presentation/dashboard_shell_widgets.dart';
import 'package:flutter/material.dart';

class ConfigPage extends StatelessWidget {
  const ConfigPage({super.key});

  @override
  Widget build(BuildContext context) {
    final controller = AppScope.of(context);
    final palette = context.dashboardPalette;
    final preferences = controller.preferences;

    return FeaturePageScaffold(
      title: 'Config',
      subtitle: 'Teme, unități de măsură, notificări și backup.',
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          _SectionCard(
            title: 'Aspect',
            icon: Icons.palette_outlined,
            child: Column(
              children: [
                _SettingRow(
                  title: 'Mod tema',
                  child: _SegmentedOption<String>(
                    value: preferences.themeMode,
                    options: const {
                      'system': 'Sistem',
                      'light': 'Light',
                      'dark': 'Dark',
                    },
                    onChanged: (value) {
                      if (value != null) {
                        controller.updatePreferences(
                          preferences.copyWith(themeMode: value),
                        );
                      }
                    },
                  ),
                ),
                const SizedBox(height: 14),
                _SettingRow(
                  title: 'Limba',
                  child: DropdownButtonFormField<String>(
                    initialValue: preferences.languageCode,
                    decoration: const InputDecoration(
                      border: OutlineInputBorder(),
                    ),
                    items: const [
                      DropdownMenuItem(value: 'ro', child: Text('Romana')),
                      DropdownMenuItem(value: 'en', child: Text('English')),
                      DropdownMenuItem(value: 'it', child: Text('Italiano')),
                      DropdownMenuItem(value: 'fr', child: Text('Francais')),
                      DropdownMenuItem(value: 'es', child: Text('Espanol')),
                      DropdownMenuItem(value: 'de', child: Text('Deutsch')),
                    ],
                    onChanged: (value) {
                      if (value != null) {
                        controller.updatePreferences(
                          preferences.copyWith(languageCode: value),
                        );
                      }
                    },
                  ),
                ),
                const SizedBox(height: 14),
                _SettingRow(
                  title: 'Paleta',
                  child: _SegmentedOption<String>(
                    value: preferences.themeVariant,
                    options: {
                      AppThemeVariant.softPastel.storageValue:
                          AppThemeVariant.softPastel.label,
                      AppThemeVariant.oceanTriplet.storageValue:
                          AppThemeVariant.oceanTriplet.label,
                    },
                    onChanged: (value) {
                      if (value != null) {
                        controller.updatePreferences(
                          preferences.copyWith(themeVariant: value),
                        );
                      }
                    },
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 18),
          _SectionCard(
            title: 'Unitati de masura',
            icon: Icons.straighten_rounded,
            child: Column(
              children: [
                _SettingRow(
                  title: 'Greutate',
                  child: _SegmentedOption<WeightUnit>(
                    value: preferences.weightUnit,
                    options: const {
                      WeightUnit.g: 'g',
                      WeightUnit.lb: 'lb',
                    },
                    onChanged: (value) {
                      if (value != null) {
                        controller.updatePreferences(
                          preferences.copyWith(weightUnit: value),
                        );
                      }
                    },
                  ),
                ),
                const SizedBox(height: 14),
                _SettingRow(
                  title: 'Inaltime',
                  child: _SegmentedOption<LengthUnit>(
                    value: preferences.heightUnit,
                    options: const {
                      LengthUnit.cm: 'cm',
                      LengthUnit.inch: 'in',
                    },
                    onChanged: (value) {
                      if (value != null) {
                        controller.updatePreferences(
                          preferences.copyWith(heightUnit: value),
                        );
                      }
                    },
                  ),
                ),
                const SizedBox(height: 14),
                _SettingRow(
                  title: 'Circumferinta cap',
                  child: _SegmentedOption<LengthUnit>(
                    value: preferences.headCircumferenceUnit,
                    options: const {
                      LengthUnit.cm: 'cm',
                      LengthUnit.inch: 'in',
                    },
                    onChanged: (value) {
                      if (value != null) {
                        controller.updatePreferences(
                          preferences.copyWith(headCircumferenceUnit: value),
                        );
                      }
                    },
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 18),
          _SectionCard(
            title: 'Notificari',
            icon: Icons.notifications_active_rounded,
            child: Column(
              children: [
                _MinutePickerRow(
                  title: 'Alaptare',
                  value: preferences.breastfeedingNotificationIntervalMinutes,
                  presets: const [0, 15, 30],
                  onChanged: (value) {
                    controller.updatePreferences(
                      preferences.copyWith(
                        breastfeedingNotificationIntervalMinutes: value,
                      ),
                    );
                  },
                ),
                const SizedBox(height: 14),
                SwitchListTile.adaptive(
                  contentPadding: EdgeInsets.zero,
                  title: Text(
                    'Notificari medicamente',
                    style: TextStyle(
                      fontWeight: FontWeight.w800,
                      color: palette.textPrimary,
                    ),
                  ),
                  subtitle: Text(
                    'Porneste sau opreste reminderele pentru doze.',
                    style: TextStyle(color: palette.textSecondary),
                  ),
                  value: preferences.medicationNotificationsEnabled,
                  activeThumbColor: palette.primary,
                  onChanged: (value) {
                    controller.updatePreferences(
                      preferences.copyWith(
                        medicationNotificationsEnabled: value,
                      ),
                    );
                  },
                ),
                const SizedBox(height: 8),
                _MinutePickerRow(
                  title: 'Avertizare inainte de doza',
                  value: preferences.medicationNotificationMinutesBefore,
                  presets: const [0, 15, 30],
                  onChanged: (value) {
                    controller.updatePreferences(
                      preferences.copyWith(
                        medicationNotificationMinutesBefore: value,
                      ),
                    );
                  },
                ),
                const SizedBox(height: 14),
                Row(
                  children: [
                    Expanded(
                      child: OutlinedButton.icon(
                        onPressed: () async {
                          final granted =
                              await controller.requestNotificationPermission();
                          if (context.mounted) {
                            ScaffoldMessenger.of(context).showSnackBar(
                              SnackBar(
                                content: Text(
                                  granted
                                      ? 'Notificarile au fost activate.'
                                      : 'Permisiunea pentru notificari nu este activa.',
                                ),
                              ),
                            );
                          }
                        },
                        icon: const Icon(Icons.notifications_active_outlined),
                        label: const Text('Activeaza notificari'),
                      ),
                    ),
                    const SizedBox(width: 10),
                    IconButton.filledTonal(
                      onPressed: controller.sendTestNotification,
                      tooltip: 'Trimite test',
                      icon: const Icon(Icons.send_rounded),
                    ),
                  ],
                ),
              ],
            ),
          ),
          const SizedBox(height: 18),
          _SectionCard(
            title: 'Preferinte alaptare',
            icon: Icons.water_drop_rounded,
            child: Column(
              children: [
                _StepperRow(
                  title: 'Flux san stang',
                  unit: 'ml/min',
                  value: preferences.leftBreastFlowRate,
                  min: 5,
                  max: 60,
                  onChanged: (value) {
                    controller.updatePreferences(
                      preferences.copyWith(leftBreastFlowRate: value),
                    );
                  },
                ),
                const SizedBox(height: 14),
                _StepperRow(
                  title: 'Flux san drept',
                  unit: 'ml/min',
                  value: preferences.rightBreastFlowRate,
                  min: 5,
                  max: 60,
                  onChanged: (value) {
                    controller.updatePreferences(
                      preferences.copyWith(rightBreastFlowRate: value),
                    );
                  },
                ),
                const SizedBox(height: 14),
                _SettingRow(
                  title: 'Mod calcul volum',
                  child: _SegmentedOption<BreastfeedingVolumeMode>(
                    value: preferences.breastfeedingVolumeMode,
                    options: const {
                      BreastfeedingVolumeMode.time: 'Timp',
                      BreastfeedingVolumeMode.age: 'Varsta',
                      BreastfeedingVolumeMode.blend: 'Mix',
                      BreastfeedingVolumeMode.custom: 'Custom',
                    },
                    onChanged: (value) {
                      if (value != null) {
                        controller.updatePreferences(
                          preferences.copyWith(
                            breastfeedingVolumeMode: value,
                          ),
                        );
                      }
                    },
                  ),
                ),
                const SizedBox(height: 14),
                _StepperRow(
                  title: 'Volum custom',
                  unit: 'ml',
                  value: preferences.customBreastfeedingVolume,
                  min: 10,
                  max: 300,
                  onChanged: (value) {
                    controller.updatePreferences(
                      preferences.copyWith(
                        customBreastfeedingVolume: value,
                      ),
                    );
                  },
                ),
              ],
            ),
          ),
          const SizedBox(height: 18),
          FilledButton.tonal(
            onPressed: controller.resetPreferences,
            style: FilledButton.styleFrom(
              foregroundColor: palette.textPrimary,
              backgroundColor: palette.warningSoft,
              padding: const EdgeInsets.symmetric(vertical: 14),
            ),
            child: const Text('Reseteaza la valorile implicite'),
          ),
          const SizedBox(height: 12),
          OutlinedButton.icon(
            onPressed: () {
              Navigator.of(context).push(
                MaterialPageRoute<void>(
                  builder: (_) => BackupPage(
                    onReload: controller.load,
                  ),
                ),
              );
            },
            icon: const Icon(Icons.backup_rounded),
            label: const Text('Backup si restore'),
          ),
        ],
      ),
    );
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

class _SettingRow extends StatelessWidget {
  const _SettingRow({
    required this.title,
    required this.child,
  });

  final String title;
  final Widget child;

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          title,
          style: TextStyle(
            fontSize: 13,
            fontWeight: FontWeight.w800,
            color: palette.textSecondary,
          ),
        ),
        const SizedBox(height: 8),
        child,
      ],
    );
  }
}

class _SegmentedOption<T> extends StatelessWidget {
  const _SegmentedOption({
    required this.value,
    required this.options,
    required this.onChanged,
  });

  final T value;
  final Map<T, String> options;
  final ValueChanged<T?> onChanged;

  @override
  Widget build(BuildContext context) {
    return SegmentedButton<T>(
      segments: options.entries
          .map(
            (entry) => ButtonSegment<T>(
              value: entry.key,
              label: Text(entry.value),
            ),
          )
          .toList(growable: false),
      selected: {value},
      showSelectedIcon: false,
      onSelectionChanged: (selection) {
        if (selection.isEmpty) {
          onChanged(null);
          return;
        }
        onChanged(selection.first);
      },
    );
  }
}

class _MinutePickerRow extends StatefulWidget {
  const _MinutePickerRow({
    required this.title,
    required this.value,
    required this.presets,
    required this.onChanged,
  });

  final String title;
  final int value;
  final List<int> presets;
  final ValueChanged<int> onChanged;

  @override
  State<_MinutePickerRow> createState() => _MinutePickerRowState();
}

class _MinutePickerRowState extends State<_MinutePickerRow> {
  late final TextEditingController _controller;

  @override
  void initState() {
    super.initState();
    _controller = TextEditingController(text: widget.value.toString());
  }

  @override
  void didUpdateWidget(covariant _MinutePickerRow oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.value != widget.value) {
      _controller.text = widget.value.toString();
    }
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          widget.title,
          style: TextStyle(
            fontSize: 13,
            fontWeight: FontWeight.w800,
            color: palette.textSecondary,
          ),
        ),
        const SizedBox(height: 8),
        Wrap(
          spacing: 8,
          runSpacing: 8,
          children: [
            for (final preset in widget.presets)
              ChoiceChip(
                label: Text(preset == 0 ? 'Off' : '${preset}m'),
                selected: widget.value == preset,
                onSelected: (_) => widget.onChanged(preset),
              ),
          ],
        ),
        const SizedBox(height: 10),
        TextField(
          controller: _controller,
          keyboardType: TextInputType.number,
          decoration: const InputDecoration(
            labelText: 'Minute custom',
            border: OutlineInputBorder(),
          ),
          onSubmitted: (raw) {
            final parsed = int.tryParse(raw);
            if (parsed != null) {
              widget.onChanged(parsed.clamp(0, 180));
            }
          },
        ),
      ],
    );
  }
}

class _StepperRow extends StatelessWidget {
  const _StepperRow({
    required this.title,
    required this.unit,
    required this.value,
    required this.min,
    required this.max,
    required this.onChanged,
  });

  final String title;
  final String unit;
  final int value;
  final int min;
  final int max;
  final ValueChanged<int> onChanged;

  @override
  Widget build(BuildContext context) {
    final palette = context.dashboardPalette;
    return Row(
      children: [
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                title,
                style: TextStyle(
                  fontSize: 13,
                  fontWeight: FontWeight.w800,
                  color: palette.textSecondary,
                ),
              ),
              const SizedBox(height: 4),
              Text(
                '$value $unit',
                style: TextStyle(
                  fontSize: 16,
                  fontWeight: FontWeight.w900,
                  color: palette.textPrimary,
                ),
              ),
            ],
          ),
        ),
        IconButton(
          onPressed: value <= min ? null : () => onChanged(value - 1),
          icon: const Icon(Icons.remove_circle_outline_rounded),
        ),
        IconButton(
          onPressed: value >= max ? null : () => onChanged(value + 1),
          icon: const Icon(Icons.add_circle_outline_rounded),
        ),
      ],
    );
  }
}
