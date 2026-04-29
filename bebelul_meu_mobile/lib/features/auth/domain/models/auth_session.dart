class AuthSession {
  const AuthSession({
    required this.id,
    required this.email,
    required this.isGuest,
    required this.plan,
    required this.planStatus,
    required this.createdAt,
    required this.lastLoginAt,
  });

  final String id;
  final String email;
  final bool isGuest;
  final String plan;
  final String planStatus;
  final DateTime createdAt;
  final DateTime lastLoginAt;

  bool get hasProAccess =>
      plan == 'pro' &&
      const {'active', 'lifetime', 'trialing'}.contains(planStatus);

  AuthSession copyWith({
    String? id,
    String? email,
    bool? isGuest,
    String? plan,
    String? planStatus,
    DateTime? createdAt,
    DateTime? lastLoginAt,
  }) {
    return AuthSession(
      id: id ?? this.id,
      email: email ?? this.email,
      isGuest: isGuest ?? this.isGuest,
      plan: plan ?? this.plan,
      planStatus: planStatus ?? this.planStatus,
      createdAt: createdAt ?? this.createdAt,
      lastLoginAt: lastLoginAt ?? this.lastLoginAt,
    );
  }

  Map<String, dynamic> toMap() {
    return {
      'id': id,
      'email': email,
      'isGuest': isGuest,
      'plan': plan,
      'planStatus': planStatus,
      'createdAt': createdAt.toIso8601String(),
      'lastLoginAt': lastLoginAt.toIso8601String(),
    };
  }

  factory AuthSession.fromMap(Map<String, dynamic> map) {
    final now = DateTime.now();
    return AuthSession(
      id: map['id'] as String? ?? 'guest',
      email: map['email'] as String? ?? 'guest@local',
      isGuest: map['isGuest'] as bool? ?? true,
      plan: map['plan'] as String? ?? 'free',
      planStatus: map['planStatus'] as String? ?? 'inactive',
      createdAt: DateTime.tryParse(map['createdAt'] as String? ?? '') ?? now,
      lastLoginAt:
          DateTime.tryParse(map['lastLoginAt'] as String? ?? '') ?? now,
    );
  }
}
