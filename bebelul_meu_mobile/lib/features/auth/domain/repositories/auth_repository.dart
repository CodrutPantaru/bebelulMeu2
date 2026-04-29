import 'package:bebelul_meu_mobile/features/auth/domain/models/auth_session.dart';

abstract class AuthRepository {
  Future<AuthSession?> getSession();

  Future<void> saveSession(AuthSession session);

  Future<void> clearSession();
}
