import 'package:bebelul_meu_mobile/app/app.dart';
import 'package:bebelul_meu_mobile/core/notifications/app_notification_service.dart';
import 'package:flutter/material.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  final notificationService = AppNotificationService();
  await notificationService.initialize();
  runApp(BebelulMeuApp(notificationService: notificationService));
}
