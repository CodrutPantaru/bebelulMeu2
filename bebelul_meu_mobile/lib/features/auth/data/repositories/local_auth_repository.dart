import 'dart:convert';

import 'package:bebelul_meu_mobile/core/storage/app_storage_keys.dart';
import 'package:bebelul_meu_mobile/core/storage/key_value_store.dart';
import 'package:bebelul_meu_mobile/features/auth/domain/models/auth_session.dart';
import 'package:bebelul_meu_mobile/features/auth/domain/repositories/auth_repository.dart';

class LocalAuthRepository implements AuthRepository {
  LocalAuthRepository(this._store);

  final KeyValueStore _store;

  @override
  Future<AuthSession?> getSession() async {
    final raw = await _store.readString(AppStorageKeys.authSession);
    if (raw == null || raw.isEmpty) {
      return null;
    }

    return AuthSession.fromMap(jsonDecode(raw) as Map<String, dynamic>);
  }

  @override
  Future<void> saveSession(AuthSession session) {
    return _store.writeString(
      AppStorageKeys.authSession,
      jsonEncode(session.toMap()),
    );
  }

  @override
  Future<void> clearSession() {
    return _store.remove(AppStorageKeys.authSession);
  }
}
