import 'package:flutter/foundation.dart';
import 'package:flutter_local_notifications/flutter_local_notifications.dart';
import 'package:flutter_timezone/flutter_timezone.dart';
import 'package:timezone/data/latest_all.dart' as tz_data;
import 'package:timezone/timezone.dart' as tz;

enum AppNotificationChannel {
  feeding,
  treatment,
  vaccine,
  inventory,
}

class AppNotificationService {
  AppNotificationService({
    FlutterLocalNotificationsPlugin? plugin,
  }) : _plugin = plugin ?? FlutterLocalNotificationsPlugin();

  final FlutterLocalNotificationsPlugin _plugin;
  bool _initialized = false;
  bool _available = true;

  bool get isAvailable => _available;

  Future<void> initialize() async {
    if (_initialized || !_available) {
      return;
    }

    try {
      tz_data.initializeTimeZones();
      await _configureLocalTimezone();

      const initializationSettings = InitializationSettings(
        android: AndroidInitializationSettings('@mipmap/ic_launcher'),
        iOS: DarwinInitializationSettings(
          requestAlertPermission: false,
          requestBadgePermission: false,
          requestSoundPermission: false,
        ),
        macOS: DarwinInitializationSettings(
          requestAlertPermission: false,
          requestBadgePermission: false,
          requestSoundPermission: false,
        ),
      );

      await _plugin.initialize(settings: initializationSettings);
      await _createAndroidChannels();
      _initialized = true;
    } catch (error) {
      _available = false;
      debugPrint('Notifications disabled: $error');
    }
  }

  Future<bool> requestPermission() async {
    await initialize();
    if (!_initialized) {
      return false;
    }

    try {
      final androidResult = await _plugin
          .resolvePlatformSpecificImplementation<
              AndroidFlutterLocalNotificationsPlugin>()
          ?.requestNotificationsPermission();

      final iOSResult = await _plugin
          .resolvePlatformSpecificImplementation<
              IOSFlutterLocalNotificationsPlugin>()
          ?.requestPermissions(alert: true, badge: true, sound: true);

      final macOSResult = await _plugin
          .resolvePlatformSpecificImplementation<
              MacOSFlutterLocalNotificationsPlugin>()
          ?.requestPermissions(alert: true, badge: true, sound: true);

      return androidResult ?? iOSResult ?? macOSResult ?? true;
    } catch (error) {
      debugPrint('Notification permission request failed: $error');
      return false;
    }
  }

  Future<bool> areNotificationsEnabled() async {
    await initialize();
    if (!_initialized) {
      return false;
    }

    try {
      return await _plugin
              .resolvePlatformSpecificImplementation<
                  AndroidFlutterLocalNotificationsPlugin>()
              ?.areNotificationsEnabled() ??
          true;
    } catch (_) {
      return false;
    }
  }

  Future<void> cancelAllScheduled() async {
    await initialize();
    if (!_initialized) {
      return;
    }

    try {
      await _plugin.cancelAllPendingNotifications();
    } catch (error) {
      debugPrint('Cancel scheduled notifications failed: $error');
    }
  }

  Future<void> scheduleFeedingReminder({
    required String childId,
    required String childName,
    required DateTime at,
  }) {
    return _schedule(
      id: _stableNotificationId('feeding:$childId'),
      channel: AppNotificationChannel.feeding,
      title: 'Hrănire pentru $childName',
      body: 'A trecut intervalul setat de la ultima masă.',
      at: at,
      payload: 'feeding:$childId',
    );
  }

  Future<void> scheduleTreatmentReminder({
    required String treatmentId,
    required String childName,
    required String medicineName,
    required String dosage,
    required DateTime at,
  }) {
    return _schedule(
      id: _stableNotificationId('treatment:$treatmentId'),
      channel: AppNotificationChannel.treatment,
      title: 'Doză pentru $childName',
      body: '$medicineName, $dosage',
      at: at,
      payload: 'treatment:$treatmentId',
    );
  }

  Future<void> scheduleVaccineReminder({
    required String vaccineId,
    required String childName,
    required String vaccineName,
    required DateTime dueDate,
    required DateTime at,
    required bool dueToday,
  }) {
    final dateLabel = _dateLabel(dueDate);
    return _schedule(
      id: _stableNotificationId(
        'vaccine:$vaccineId:${dueToday ? 'due' : 'week'}',
      ),
      channel: AppNotificationChannel.vaccine,
      title: dueToday ? 'Vaccin azi' : 'Vaccin în curând',
      body: '$childName are $vaccineName programat pe $dateLabel.',
      at: at,
      payload: 'vaccine:$vaccineId',
    );
  }

  Future<void> scheduleInventoryReminder({
    required String key,
    required String title,
    required String body,
    required DateTime at,
  }) {
    return _schedule(
      id: _stableNotificationId('inventory:$key'),
      channel: AppNotificationChannel.inventory,
      title: title,
      body: body,
      at: at,
      payload: 'inventory:$key',
    );
  }

  Future<void> showTestNotification() async {
    await initialize();
    if (!_initialized) {
      return;
    }

    await _plugin.show(
      id: _stableNotificationId('test-now'),
      title: 'Notificări active',
      body: 'Bebelul Meu poate trimite remindere pe acest dispozitiv.',
      notificationDetails: _detailsFor(AppNotificationChannel.inventory),
    );
  }

  Future<void> _schedule({
    required int id,
    required AppNotificationChannel channel,
    required String title,
    required String body,
    required DateTime at,
    required String payload,
  }) async {
    await initialize();
    if (!_initialized || at.isBefore(DateTime.now())) {
      return;
    }

    try {
      await _plugin.zonedSchedule(
        id: id,
        title: title,
        body: body,
        scheduledDate: tz.TZDateTime.from(at, tz.local),
        notificationDetails: _detailsFor(channel),
        androidScheduleMode: AndroidScheduleMode.inexactAllowWhileIdle,
        payload: payload,
      );
    } catch (error) {
      debugPrint('Schedule notification failed: $error');
    }
  }

  Future<void> _configureLocalTimezone() async {
    try {
      final timezone = await FlutterTimezone.getLocalTimezone();
      tz.setLocalLocation(tz.getLocation(timezone.identifier));
    } catch (_) {
      tz.setLocalLocation(tz.UTC);
    }
  }

  Future<void> _createAndroidChannels() async {
    final androidPlugin = _plugin.resolvePlatformSpecificImplementation<
        AndroidFlutterLocalNotificationsPlugin>();
    if (androidPlugin == null) {
      return;
    }

    for (final channel in _androidChannels) {
      await androidPlugin.createNotificationChannel(channel);
    }
  }

  NotificationDetails _detailsFor(AppNotificationChannel channel) {
    final androidChannel = _androidChannelFor(channel);
    return NotificationDetails(
      android: AndroidNotificationDetails(
        androidChannel.id,
        androidChannel.name,
        channelDescription: androidChannel.description,
        importance: Importance.high,
        priority: Priority.high,
        category: AndroidNotificationCategory.reminder,
      ),
      iOS: const DarwinNotificationDetails(
        presentAlert: true,
        presentBadge: true,
        presentSound: true,
      ),
      macOS: const DarwinNotificationDetails(
        presentAlert: true,
        presentBadge: true,
        presentSound: true,
      ),
    );
  }

  AndroidNotificationChannel _androidChannelFor(
    AppNotificationChannel channel,
  ) {
    return switch (channel) {
      AppNotificationChannel.feeding => _feedingChannel,
      AppNotificationChannel.treatment => _treatmentChannel,
      AppNotificationChannel.vaccine => _vaccineChannel,
      AppNotificationChannel.inventory => _inventoryChannel,
    };
  }

  int _stableNotificationId(String key) {
    var hash = 0x811c9dc5;
    for (final unit in key.codeUnits) {
      hash ^= unit;
      hash = (hash * 0x01000193) & 0x7fffffff;
    }
    return hash == 0 ? 1 : hash;
  }

  String _dateLabel(DateTime date) {
    final day = date.day.toString().padLeft(2, '0');
    final month = date.month.toString().padLeft(2, '0');
    return '$day.$month.${date.year}';
  }

  static const _feedingChannel = AndroidNotificationChannel(
    'bebelul_meu_feeding',
    'Hrănire',
    description: 'Remindere pentru alăptare, biberon și formulă.',
    importance: Importance.high,
  );

  static const _treatmentChannel = AndroidNotificationChannel(
    'bebelul_meu_treatments',
    'Tratamente',
    description: 'Remindere pentru dozele de medicamente.',
    importance: Importance.high,
  );

  static const _vaccineChannel = AndroidNotificationChannel(
    'bebelul_meu_vaccines',
    'Vaccinări',
    description: 'Remindere pentru vaccinuri programate.',
    importance: Importance.high,
  );

  static const _inventoryChannel = AndroidNotificationChannel(
    'bebelul_meu_inventory',
    'Stocuri',
    description: 'Alerte pentru medicamente, scutece și lapte praf.',
    importance: Importance.high,
  );

  static const _androidChannels = [
    _feedingChannel,
    _treatmentChannel,
    _vaccineChannel,
    _inventoryChannel,
  ];
}
