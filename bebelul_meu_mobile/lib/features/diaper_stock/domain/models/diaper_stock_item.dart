enum DiaperSize {
  newborn,
  small,
  medium,
  large,
  xlarge;

  static DiaperSize fromValue(String value) {
    return DiaperSize.values.firstWhere(
      (item) => item.name == value,
      orElse: () => DiaperSize.medium,
    );
  }

  String get label {
    return switch (this) {
      DiaperSize.newborn => 'Newborn',
      DiaperSize.small => 'Small',
      DiaperSize.medium => 'Medium',
      DiaperSize.large => 'Large',
      DiaperSize.xlarge => 'XL',
    };
  }
}

enum DiaperStockStatus {
  ok,
  low,
  critical,
}

class DiaperStockItem {
  const DiaperStockItem({
    required this.id,
    required this.brand,
    required this.size,
    required this.stockCount,
    required this.initialStock,
    required this.avgDailyUsage,
    required this.lastRestockDate,
    required this.lastModified,
    this.customBrand,
    this.price,
    this.notes,
    this.usedBy = const [],
  });

  final String id;
  final String brand;
  final String? customBrand;
  final DiaperSize size;
  final int stockCount;
  final int initialStock;
  final double avgDailyUsage;
  final double? price;
  final String? notes;
  final DateTime lastRestockDate;
  final DateTime lastModified;
  final List<String> usedBy;

  String get displayBrand =>
      brand == 'other' && (customBrand ?? '').isNotEmpty ? customBrand! : brand;

  int? daysLeft() {
    if (avgDailyUsage <= 0) {
      return null;
    }
    return (stockCount / avgDailyUsage).ceil();
  }

  DiaperStockStatus status() {
    final days = daysLeft();
    if (days == null) {
      return DiaperStockStatus.ok;
    }
    if (days <= 2 || stockCount <= 5) {
      return DiaperStockStatus.critical;
    }
    if (days <= 5 || stockCount <= 12) {
      return DiaperStockStatus.low;
    }
    return DiaperStockStatus.ok;
  }

  DiaperStockItem copyWith({
    String? id,
    String? brand,
    String? customBrand,
    DiaperSize? size,
    int? stockCount,
    int? initialStock,
    double? avgDailyUsage,
    double? price,
    String? notes,
    DateTime? lastRestockDate,
    DateTime? lastModified,
    List<String>? usedBy,
    bool clearCustomBrand = false,
    bool clearPrice = false,
    bool clearNotes = false,
  }) {
    return DiaperStockItem(
      id: id ?? this.id,
      brand: brand ?? this.brand,
      customBrand: clearCustomBrand ? null : customBrand ?? this.customBrand,
      size: size ?? this.size,
      stockCount: stockCount ?? this.stockCount,
      initialStock: initialStock ?? this.initialStock,
      avgDailyUsage: avgDailyUsage ?? this.avgDailyUsage,
      price: clearPrice ? null : price ?? this.price,
      notes: clearNotes ? null : notes ?? this.notes,
      lastRestockDate: lastRestockDate ?? this.lastRestockDate,
      lastModified: lastModified ?? this.lastModified,
      usedBy: usedBy ?? this.usedBy,
    );
  }

  Map<String, dynamic> toMap() {
    return {
      'id': id,
      'brand': brand,
      'customBrand': customBrand,
      'size': size.name,
      'stockCount': stockCount,
      'initialStock': initialStock,
      'avgDailyUsage': avgDailyUsage,
      'price': price,
      'notes': notes,
      'lastRestockDate': lastRestockDate.toIso8601String(),
      'lastModified': lastModified.toIso8601String(),
      'usedBy': usedBy,
    };
  }

  factory DiaperStockItem.fromMap(Map<String, dynamic> map) {
    final now = DateTime.now();
    final stock = map['stockCount'] as int? ?? 0;
    return DiaperStockItem(
      id: map['id'] as String,
      brand: map['brand'] as String? ?? 'pampers',
      customBrand: map['customBrand'] as String?,
      size: DiaperSize.fromValue(map['size'] as String? ?? ''),
      stockCount: stock,
      initialStock: map['initialStock'] as int? ?? stock,
      avgDailyUsage: (map['avgDailyUsage'] as num?)?.toDouble() ?? 6,
      price: (map['price'] as num?)?.toDouble(),
      notes: map['notes'] as String?,
      lastRestockDate:
          DateTime.tryParse(map['lastRestockDate'] as String? ?? '') ?? now,
      lastModified:
          DateTime.tryParse(map['lastModified'] as String? ?? '') ?? now,
      usedBy: (map['usedBy'] as List<dynamic>? ?? const [])
          .cast<String>()
          .toList(growable: false),
    );
  }
}
