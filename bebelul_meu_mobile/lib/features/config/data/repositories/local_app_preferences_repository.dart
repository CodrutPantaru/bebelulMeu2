import 'dart:convert';

import 'package:bebelul_meu_mobile/core/storage/app_storage_keys.dart';
import 'package:bebelul_meu_mobile/core/storage/key_value_store.dart';
import 'package:bebelul_meu_mobile/features/config/domain/models/app_preferences.dart';
import 'package:bebelul_meu_mobile/features/config/domain/repositories/app_preferences_repository.dart';

class LocalAppPreferencesRepository implements AppPreferencesRepository {
  LocalAppPreferencesRepository(this._store);

  final KeyValueStore _store;

  @override
  Future<AppPreferences?> getPreferences() async {
    final raw = await _store.readString(AppStorageKeys.appPreferences);
    if (raw == null || raw.isEmpty) {
      return null;
    }

    return AppPreferences.fromMap(jsonDecode(raw) as Map<String, dynamic>);
  }

  @override
  Future<void> savePreferences(AppPreferences preferences) {
    return _store.writeString(
      AppStorageKeys.appPreferences,
      jsonEncode(preferences.toMap()),
    );
  }
}
