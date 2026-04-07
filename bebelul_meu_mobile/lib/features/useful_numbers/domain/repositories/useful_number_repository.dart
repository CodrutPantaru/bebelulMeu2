import 'package:bebelul_meu_mobile/features/useful_numbers/domain/models/useful_number.dart';

abstract class UsefulNumberRepository {
  Future<List<UsefulNumber>> getUsefulNumbers();

  Future<void> saveUsefulNumbers(List<UsefulNumber> items);
}
