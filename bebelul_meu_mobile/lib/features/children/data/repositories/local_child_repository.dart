import 'dart:convert';

import 'package:bebelul_meu_mobile/core/storage/app_storage_keys.dart';
import 'package:bebelul_meu_mobile/core/storage/key_value_store.dart';
import 'package:bebelul_meu_mobile/features/children/data/seed/seed_children.dart';
import 'package:bebelul_meu_mobile/features/children/domain/models/child.dart';
import 'package:bebelul_meu_mobile/features/children/domain/repositories/child_repository.dart';

class LocalChildRepository implements ChildRepository {
  LocalChildRepository(this._store);

  final KeyValueStore _store;

  @override
  Future<List<Child>> getChildren() async {
    final raw = await _store.readString(AppStorageKeys.children);
    if (raw == null || raw.isEmpty) {
      await saveChildren(seedChildren);
      return seedChildren;
    }

    final decoded = jsonDecode(raw) as List<dynamic>;
    return decoded
        .cast<Map<String, dynamic>>()
        .map(Child.fromMap)
        .toList(growable: false);
  }

  @override
  Future<Child?> getChildById(String id) async {
    final children = await getChildren();
    for (final child in children) {
      if (child.id == id) {
        return child;
      }
    }

    return null;
  }

  @override
  Future<String?> getActiveChildId() {
    return _store.readString(AppStorageKeys.activeChildId);
  }

  @override
  Future<void> saveChildren(List<Child> children) {
    final payload =
        children.map((item) => item.toMap()).toList(growable: false);
    return _store.writeString(
      AppStorageKeys.children,
      jsonEncode(payload),
    );
  }

  @override
  Future<void> setActiveChildId(String? childId) async {
    if (childId == null || childId.isEmpty) {
      await _store.remove(AppStorageKeys.activeChildId);
      return;
    }

    await _store.writeString(AppStorageKeys.activeChildId, childId);
  }
}
