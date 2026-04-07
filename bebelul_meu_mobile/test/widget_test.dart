import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'package:bebelul_meu_mobile/app/app.dart';

void main() {
  testWidgets('app loads dashboard shell', (WidgetTester tester) async {
    SharedPreferences.setMockInitialValues({});

    await tester.pumpWidget(const BebelulMeuApp());
    await tester.pumpAndSettle();

    expect(
      find.byWidgetPredicate(
        (widget) =>
            widget is RichText &&
            widget.text.toPlainText().contains('Bebelul Meu'),
      ),
      findsOneWidget,
    );
    expect(find.text('Instrumente'), findsOneWidget);
    expect(find.text('Matei'), findsAtLeastNWidgets(1));
  });
}
