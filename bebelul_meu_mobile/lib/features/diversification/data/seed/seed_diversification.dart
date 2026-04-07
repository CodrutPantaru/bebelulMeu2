import 'package:bebelul_meu_mobile/features/diversification/domain/models/diversification_entry.dart';

class DiversificationSeedTemplate {
  const DiversificationSeedTemplate({
    required this.name,
    required this.category,
    required this.stage,
    this.allergens = const [],
    this.notes,
    this.liked = false,
    this.rejected = false,
  });

  final String name;
  final String category;
  final FoodStage stage;
  final List<String> allergens;
  final String? notes;
  final bool liked;
  final bool rejected;
}

const diversificationSeedTemplates = {
  'matei': [
    DiversificationSeedTemplate(
      name: 'Morcov',
      category: 'Legume',
      stage: FoodStage.stage1,
      liked: true,
      notes: 'Piure fin, tolerat bine.',
    ),
    DiversificationSeedTemplate(
      name: 'Dovlecel',
      category: 'Legume',
      stage: FoodStage.stage1,
      liked: true,
    ),
    DiversificationSeedTemplate(
      name: 'Mar copt',
      category: 'Fructe',
      stage: FoodStage.stage2,
      rejected: true,
      notes: 'A refuzat la prima incercare.',
    ),
  ],
  'maria': [
    DiversificationSeedTemplate(
      name: 'Pui',
      category: 'Carne',
      stage: FoodStage.stage2,
      liked: true,
    ),
    DiversificationSeedTemplate(
      name: 'Somon',
      category: 'Peste',
      stage: FoodStage.stage3,
      allergens: ['fish'],
      liked: true,
    ),
    DiversificationSeedTemplate(
      name: 'Iaurt',
      category: 'Lactate',
      stage: FoodStage.stage4,
      allergens: ['lactose'],
      liked: true,
    ),
  ],
};
