import 'package:bebelul_meu_mobile/features/config/domain/models/app_preferences.dart';

abstract class AppPreferencesRepository {
  Future<AppPreferences?> getPreferences();

  Future<void> savePreferences(AppPreferences preferences);
}
