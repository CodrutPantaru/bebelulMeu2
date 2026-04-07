enum DevelopmentCategory {
  motorGross,
  motorFine,
  language,
  socialCognitive;

  static DevelopmentCategory fromValue(String value) {
    return switch (value) {
      'motor-gross' => DevelopmentCategory.motorGross,
      'motor-fine' => DevelopmentCategory.motorFine,
      'language' => DevelopmentCategory.language,
      'social-cognitive' => DevelopmentCategory.socialCognitive,
      _ => DevelopmentCategory.motorGross,
    };
  }

  String toStorageValue() {
    return switch (this) {
      DevelopmentCategory.motorGross => 'motor-gross',
      DevelopmentCategory.motorFine => 'motor-fine',
      DevelopmentCategory.language => 'language',
      DevelopmentCategory.socialCognitive => 'social-cognitive',
    };
  }
}

class DevelopmentMilestone {
  const DevelopmentMilestone({
    required this.id,
    required this.category,
    required this.ageMonths,
    required this.title,
    required this.description,
    this.tips = const [],
  });

  final String id;
  final DevelopmentCategory category;
  final int ageMonths;
  final String title;
  final String description;
  final List<String> tips;
}

class ChildMilestoneEntry {
  const ChildMilestoneEntry({
    required this.id,
    required this.childId,
    required this.milestoneId,
    required this.isCompleted,
    required this.createdAt,
    required this.lastModified,
    this.completedAt,
    this.notes,
  });

  final String id;
  final String childId;
  final String milestoneId;
  final bool isCompleted;
  final DateTime? completedAt;
  final String? notes;
  final DateTime createdAt;
  final DateTime lastModified;

  ChildMilestoneEntry copyWith({
    String? id,
    String? childId,
    String? milestoneId,
    bool? isCompleted,
    DateTime? completedAt,
    bool clearCompletedAt = false,
    String? notes,
    bool clearNotes = false,
    DateTime? createdAt,
    DateTime? lastModified,
  }) {
    return ChildMilestoneEntry(
      id: id ?? this.id,
      childId: childId ?? this.childId,
      milestoneId: milestoneId ?? this.milestoneId,
      isCompleted: isCompleted ?? this.isCompleted,
      completedAt: clearCompletedAt ? null : (completedAt ?? this.completedAt),
      notes: clearNotes ? null : (notes ?? this.notes),
      createdAt: createdAt ?? this.createdAt,
      lastModified: lastModified ?? this.lastModified,
    );
  }

  factory ChildMilestoneEntry.fromMap(Map<String, dynamic> map) {
    return ChildMilestoneEntry(
      id: map['id'] as String,
      childId: map['childId'] as String,
      milestoneId: map['milestoneId'] as String,
      isCompleted: map['isCompleted'] as bool? ?? false,
      completedAt: map['completedAt'] == null
          ? null
          : DateTime.parse(map['completedAt'] as String),
      notes: map['notes'] as String?,
      createdAt: DateTime.parse(map['createdAt'] as String),
      lastModified: DateTime.parse(map['lastModified'] as String),
    );
  }

  Map<String, dynamic> toMap() {
    return {
      'id': id,
      'childId': childId,
      'milestoneId': milestoneId,
      'isCompleted': isCompleted,
      'completedAt': completedAt?.toIso8601String(),
      'notes': notes,
      'createdAt': createdAt.toIso8601String(),
      'lastModified': lastModified.toIso8601String(),
    };
  }
}

class AgeRange {
  const AgeRange({
    required this.label,
    required this.minMonths,
    required this.maxMonths,
  });

  final String label;
  final int minMonths;
  final int maxMonths;
}

const developmentAgeRanges = [
  AgeRange(label: '0-3 luni', minMonths: 0, maxMonths: 3),
  AgeRange(label: '4-8 luni', minMonths: 4, maxMonths: 8),
  AgeRange(label: '9-12 luni', minMonths: 9, maxMonths: 12),
  AgeRange(label: '13-18 luni', minMonths: 13, maxMonths: 18),
  AgeRange(label: '19-24 luni', minMonths: 19, maxMonths: 24),
  AgeRange(label: '25-30 luni', minMonths: 25, maxMonths: 30),
  AgeRange(label: '31-36 luni', minMonths: 31, maxMonths: 36),
];

const developmentMilestones = [
  DevelopmentMilestone(
    id: 'mg_2',
    category: DevelopmentCategory.motorGross,
    ageMonths: 2,
    title: 'Ridica capul scurt din pozitia pe burtica',
    description: 'Controleaza mai bine gatul si capul in timpul tummy time.',
    tips: ['Cateva minute de tummy time zilnic', 'Suprafata ferma si sigura'],
  ),
  DevelopmentMilestone(
    id: 'mg_6',
    category: DevelopmentCategory.motorGross,
    ageMonths: 6,
    title: 'Se rostogoleste',
    description: 'Trece de pe spate pe burta sau invers.',
    tips: ['Foloseste jucarii motivante', 'Incurajeaza miscarea pe podea'],
  ),
  DevelopmentMilestone(
    id: 'mf_6',
    category: DevelopmentCategory.motorFine,
    ageMonths: 6,
    title: 'Apuca obiecte cu toata palma',
    description: 'Transfera jucarii intre maini si le duce la gura.',
    tips: ['Ofera jucarii usoare', 'Schimba texturile'],
  ),
  DevelopmentMilestone(
    id: 'lang_9',
    category: DevelopmentCategory.language,
    ageMonths: 9,
    title: 'Silabe repetitive',
    description: 'Spune sunete de tipul ma-ma, ba-ba sau da-da.',
    tips: ['Vorbeste des cu copilul', 'Repeta sunetele pe care le emite'],
  ),
  DevelopmentMilestone(
    id: 'sc_9',
    category: DevelopmentCategory.socialCognitive,
    ageMonths: 9,
    title: 'Raspunde la nume',
    description: 'Isi intoarce atentia cand este strigat.',
    tips: ['Jocuri cu numele', 'Contact vizual si expresii clare'],
  ),
  DevelopmentMilestone(
    id: 'mg_12',
    category: DevelopmentCategory.motorGross,
    ageMonths: 12,
    title: 'Sta in picioare cu sprijin',
    description: 'Se ridica si isi mentine echilibrul cu ajutor.',
    tips: ['Mobilier sigur', 'Mult timp pe podea'],
  ),
  DevelopmentMilestone(
    id: 'mf_15',
    category: DevelopmentCategory.motorFine,
    ageMonths: 15,
    title: 'Pune obiecte in cutii',
    description: 'Manipuleaza obiecte mici si le aseaza intentionat.',
    tips: ['Cutii si cuburi moi', 'Jocuri de sortare simple'],
  ),
  DevelopmentMilestone(
    id: 'lang_18',
    category: DevelopmentCategory.language,
    ageMonths: 18,
    title: 'Foloseste cateva cuvinte clare',
    description: 'Numeste persoane sau obiecte familiare.',
    tips: ['Citit zilnic', 'Numeste actiunile de peste zi'],
  ),
  DevelopmentMilestone(
    id: 'sc_24',
    category: DevelopmentCategory.socialCognitive,
    ageMonths: 24,
    title: 'Imita activitati simple',
    description: 'Reproduce actiuni vazute la adulti in joaca.',
    tips: ['Joc simbolic', 'Implica-l in rutine usoare'],
  ),
  DevelopmentMilestone(
    id: 'mg_30',
    category: DevelopmentCategory.motorGross,
    ageMonths: 30,
    title: 'Alearga si urca trepte',
    description: 'Coordonarea globala devine mai stabila.',
    tips: ['Activitate zilnica in aer liber', 'Trasee simple de miscare'],
  ),
];
