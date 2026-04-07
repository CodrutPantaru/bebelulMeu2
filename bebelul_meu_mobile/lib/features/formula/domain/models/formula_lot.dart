class FormulaLot {
  const FormulaLot({
    required this.id,
    required this.brand,
    required this.doseMl,
    required this.stockCount,
    required this.avgDailyUsage,
    required this.lastRestockDate,
    required this.lastModified,
    this.variant,
    this.numberOfPackages,
    this.packageGrams,
    this.consumedPortions,
    this.notes,
    this.usedBy = const [],
  });

  final String id;
  final String brand;
  final String? variant;
  final int? numberOfPackages;
  final int? packageGrams;
  final int doseMl;
  final int stockCount;
  final int avgDailyUsage;
  final int? consumedPortions;
  final DateTime lastRestockDate;
  final String? notes;
  final DateTime lastModified;
  final List<String> usedBy;

  FormulaLot copyWith({
    String? id,
    String? brand,
    String? variant,
    int? numberOfPackages,
    int? packageGrams,
    int? doseMl,
    int? stockCount,
    int? avgDailyUsage,
    int? consumedPortions,
    String? notes,
    DateTime? lastRestockDate,
    DateTime? lastModified,
    List<String>? usedBy,
    bool clearVariant = false,
    bool clearNumberOfPackages = false,
    bool clearPackageGrams = false,
    bool clearConsumedPortions = false,
    bool clearNotes = false,
  }) {
    return FormulaLot(
      id: id ?? this.id,
      brand: brand ?? this.brand,
      variant: clearVariant ? null : variant ?? this.variant,
      numberOfPackages: clearNumberOfPackages
          ? null
          : numberOfPackages ?? this.numberOfPackages,
      packageGrams:
          clearPackageGrams ? null : packageGrams ?? this.packageGrams,
      doseMl: doseMl ?? this.doseMl,
      stockCount: stockCount ?? this.stockCount,
      avgDailyUsage: avgDailyUsage ?? this.avgDailyUsage,
      consumedPortions: clearConsumedPortions
          ? null
          : consumedPortions ?? this.consumedPortions,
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
      'variant': variant,
      'numberOfPackages': numberOfPackages,
      'packageGrams': packageGrams,
      'doseMl': doseMl,
      'stockCount': stockCount,
      'avgDailyUsage': avgDailyUsage,
      'consumedPortions': consumedPortions,
      'lastRestockDate': lastRestockDate.toIso8601String(),
      'notes': notes,
      'lastModified': lastModified.toIso8601String(),
      'usedBy': usedBy,
    };
  }

  factory FormulaLot.fromMap(Map<String, dynamic> map) {
    return FormulaLot(
      id: map['id'] as String,
      brand: map['brand'] as String,
      variant: map['variant'] as String?,
      numberOfPackages: map['numberOfPackages'] as int?,
      packageGrams: map['packageGrams'] as int?,
      doseMl: map['doseMl'] as int? ?? 150,
      stockCount: map['stockCount'] as int? ?? 0,
      avgDailyUsage: map['avgDailyUsage'] as int? ?? 0,
      consumedPortions: map['consumedPortions'] as int?,
      lastRestockDate: DateTime.parse(map['lastRestockDate'] as String),
      notes: map['notes'] as String?,
      lastModified: DateTime.parse(map['lastModified'] as String),
      usedBy: (map['usedBy'] as List<dynamic>? ?? const [])
          .cast<String>()
          .toList(growable: false),
    );
  }
}
