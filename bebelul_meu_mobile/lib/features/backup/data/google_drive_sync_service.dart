import 'dart:async';
import 'dart:convert';

import 'package:bebelul_meu_mobile/core/config/app_env.dart';
import 'package:bebelul_meu_mobile/features/backup/data/backup_service.dart';
import 'package:extension_google_sign_in_as_googleapis_auth/extension_google_sign_in_as_googleapis_auth.dart';
import 'package:google_sign_in/google_sign_in.dart';
import 'package:googleapis/drive/v3.dart' as drive;
import 'package:googleapis_auth/googleapis_auth.dart' as auth;

class GoogleDriveSyncService {
  GoogleDriveSyncService(this._backupService) {
    _googleSignIn = GoogleSignIn.instance;
  }

  final BackupService _backupService;
  late final GoogleSignIn _googleSignIn;

  static const _scopes = <String>[drive.DriveApi.driveAppdataScope];
  static const _fileName = 'bebelu_data.json';

  bool _initialized = false;
  bool _isAuthenticated = false;
  bool _isBusy = false;
  bool _isAvailable = true;
  String? _lastError;
  DateTime? _lastDriveSyncAt;
  StreamSubscription<GoogleSignInAuthenticationEvent>? _authSubscription;

  bool get isAuthenticated => _isAuthenticated;
  bool get isBusy => _isBusy;
  bool get isAvailable => _isAvailable;
  String? get lastError => _lastError;
  DateTime? get lastDriveSyncAt => _lastDriveSyncAt;

  Future<void> initialize() async {
    if (_initialized) {
      return;
    }

    try {
      await _googleSignIn.initialize(
        serverClientId: AppEnv.googleServerClientId,
      );
      _authSubscription = _googleSignIn.authenticationEvents.listen((event) {
        final account = switch (event) {
          GoogleSignInAuthenticationEventSignIn() => event.user,
          GoogleSignInAuthenticationEventSignOut() => null,
        };
        _isAuthenticated = account != null;
      });
      final account = await _googleSignIn.attemptLightweightAuthentication();
      _isAuthenticated = account != null;
    } on UnimplementedError {
      _isAvailable = false;
      _lastError = 'Google Sign-In nu este disponibil in mediul curent.';
      _isAuthenticated = false;
    } catch (err) {
      _isAvailable = false;
      _lastError = err.toString();
      _isAuthenticated = false;
    }
    _initialized = true;
  }

  Future<void> dispose() async {
    await _authSubscription?.cancel();
  }

  Future<bool> signIn() async {
    await initialize();
    if (!_isAvailable) {
      return false;
    }
    _lastError = null;
    try {
      await _googleSignIn.authenticate(scopeHint: _scopes);
      _isAuthenticated = true;
      return true;
    } catch (err) {
      _lastError = err.toString();
      return false;
    }
  }

  Future<void> signOut() async {
    await initialize();
    if (!_isAvailable) {
      return;
    }
    await _googleSignIn.disconnect();
    _isAuthenticated = false;
  }

  Future<bool> uploadBackup() async {
    return _runBusy(() async {
      final client = await _buildAuthenticatedClient(interactive: true);
      if (client == null) {
        return false;
      }

      final api = drive.DriveApi(client);
      final json = await _backupService.exportBackupJson();
      final fileId = await _findFileId(api);
      final bytes = utf8.encode(json);
      final media = drive.Media(
        Stream<List<int>>.value(bytes),
        bytes.length,
        contentType: 'application/json',
      );

      try {
        if (fileId == null) {
          final metadata = drive.File()
            ..name = _fileName
            ..parents = ['appDataFolder'];
          await api.files.create(metadata, uploadMedia: media);
        } else {
          await api.files.update(
            drive.File(),
            fileId,
            uploadMedia: media,
          );
        }
        _lastDriveSyncAt = DateTime.now();
        _lastError = null;
        return true;
      } finally {
        client.close();
      }
    });
  }

  Future<String?> downloadBackupJson() async {
    return _runBusy(() async {
      final client = await _buildAuthenticatedClient(interactive: true);
      if (client == null) {
        return null;
      }

      final api = drive.DriveApi(client);
      try {
        final fileId = await _findFileId(api);
        if (fileId == null) {
          _lastError = 'Nu exista backup in Google Drive.';
          return null;
        }

        final response = await client.get(
          Uri.parse(
            'https://www.googleapis.com/drive/v3/files/$fileId?alt=media',
          ),
        );
        if (response.statusCode < 200 || response.statusCode >= 300) {
          _lastError = 'Download failed: ${response.statusCode}';
          return null;
        }
        _lastDriveSyncAt = DateTime.now();
        _lastError = null;
        return response.body;
      } finally {
        client.close();
      }
    });
  }

  Future<bool> restoreFromDrive() async {
    final json = await downloadBackupJson();
    if (json == null) {
      return false;
    }
    await _backupService.importBackupJson(json);
    return true;
  }

  Future<T> _runBusy<T>(Future<T> Function() action) async {
    await initialize();
    if (!_isAvailable) {
      _lastError ??= 'Google Sign-In nu este disponibil in mediul curent.';
      return await action();
    }
    _isBusy = true;
    try {
      return await action();
    } finally {
      _isBusy = false;
    }
  }

  Future<String?> _findFileId(drive.DriveApi api) async {
    final result = await api.files.list(
      q: "name='$_fileName' and trashed=false",
      spaces: 'appDataFolder',
      $fields: 'files(id, modifiedTime)',
    );
    final file = result.files?.isEmpty ?? true ? null : result.files!.first;
    if (file?.modifiedTime != null) {
      _lastDriveSyncAt = file!.modifiedTime;
    }
    return file?.id;
  }

  Future<auth.AuthClient?> _buildAuthenticatedClient({
    required bool interactive,
  }) async {
    await initialize();
    if (!_isAvailable) {
      return null;
    }
    GoogleSignInAccount? account =
        await _googleSignIn.attemptLightweightAuthentication();
    account ??= interactive
        ? await _googleSignIn.authenticate(scopeHint: _scopes)
        : null;
    if (account == null) {
      _lastError = 'Autentificarea Google a esuat.';
      return null;
    }

    var authorization =
        await account.authorizationClient.authorizationForScopes(_scopes);
    if (authorization == null && interactive) {
      authorization =
          await account.authorizationClient.authorizeScopes(_scopes);
    }
    if (authorization == null) {
      _lastError = 'Nu s-a putut obtine autorizarea pentru Drive.';
      return null;
    }

    _isAuthenticated = true;
    return authorization.authClient(scopes: _scopes);
  }
}
