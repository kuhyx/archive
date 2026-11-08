import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:home_inventory/data/item_repository.dart';
import 'package:home_inventory/models/adjustment.dart';
import 'package:home_inventory/screens/items_screen.dart';
import 'package:home_inventory/screens/shopping_screen.dart';

import '../support/builders.dart';
import '../support/pump.dart';

void main() {
  final at = DateTime.utc(2026, 7, 26);
  late ItemRepository repo;

  setUp(() async {
    repo = await ItemRepository.openInMemory();
  });

  tearDown(() async {
    await repo.close();
  });

  Future<void> pumpScreen(WidgetTester tester, Widget screen) async {
    tester.view.physicalSize = const Size(1080, 2400);
    tester.view.devicePixelRatio = 2.625;
    addTearDown(tester.view.reset);
    await pumpApp(tester, screen);
    await tester.pumpAndSettle();
  }

  Future<void> seed() async {
    final office = await repo.createLocation(name: 'Office', now: at);
    await repo.upsert(
      itemFixture(
        id: 'low',
        name: 'Tape',
        quantity: 1,
        unit: 'roll',
        lowStockAt: 2,
        locationId: office.id,
        category: 'Stationery',
        bestBefore: DateTime.utc(2030, 1, 2),
      ),
    );
    await repo.upsert(
      itemFixture(id: 'ok', name: 'Stapler', quantity: 5, wanted: true),
    );
    await repo.upsert(itemFixture(id: 'sell', name: 'Lamp', sellable: true));
  }

  Future<void> toggle(WidgetTester tester, String chip) async {
    final target = find.widgetWithText(FilterChip, chip);
    await tester.ensureVisible(target);
    await tester.pumpAndSettle();
    await tester.tap(target);
    await tester.pumpAndSettle();
  }

  testWidgets('facet chips narrow the grid and toggle back', (tester) async {
    await seed();
    await pumpScreen(tester, ItemsScreen(repository: repo, now: () => at));

    await toggle(tester, 'Low');
    expect(find.text('Tape'), findsOneWidget);
    expect(find.text('Stapler'), findsNothing);
    await toggle(tester, 'Low');
    expect(find.text('Stapler'), findsOneWidget);

    await toggle(tester, 'Due soon');
    expect(find.text('Tape'), findsNothing);
    await toggle(tester, 'Due soon');

    await toggle(tester, 'Wanted');
    expect(find.text('Stapler'), findsOneWidget);
    expect(find.text('Lamp'), findsNothing);
    await toggle(tester, 'Sellable');
    expect(find.text('Stapler'), findsNothing);
    await toggle(tester, 'Wanted');
    expect(find.text('Lamp'), findsOneWidget);
    await toggle(tester, 'Sellable');
    expect(find.text('Stapler'), findsOneWidget);
  });

  testWidgets('a long-press shows stock, place, dates and adjusts', (
    tester,
  ) async {
    await seed();
    await pumpScreen(tester, ItemsScreen(repository: repo, now: () => at));

    await tester.longPress(find.text('Tape'));
    await tester.pumpAndSettle();

    expect(find.textContaining('Office'), findsOneWidget);
    expect(find.text('2030-01-02'), findsOneWidget);
    expect(find.text('≤ 2 roll'), findsOneWidget);
    expect(find.text('Stationery'), findsOneWidget);

    await tester.tap(find.byTooltip('Added one'));
    await tester.pumpAndSettle();
    expect(repo.item('low')?.quantity, 2);
    await tester.tap(find.byTooltip('Used one'));
    await tester.pumpAndSettle();
    expect(repo.item('low')?.quantity, 1);
    expect(repo.historyFor('low').last.source, AdjustmentSource.use);

    await tester.tap(find.byKey(const ValueKey<String>('item-info-open')));
    await tester.pumpAndSettle();
    expect(find.byIcon(Icons.edit_outlined), findsOneWidget);
  });

  testWidgets('an item with nothing extra shows just its tile', (
    tester,
  ) async {
    await seed();
    await pumpScreen(tester, ItemsScreen(repository: repo, now: () => at));

    await tester.longPress(find.text('Lamp'));
    await tester.pumpAndSettle();

    expect(find.byIcon(Icons.event_outlined), findsNothing);
    expect(find.byIcon(Icons.low_priority), findsNothing);
    await tester.tap(find.text('Lamp').last);
    await tester.pumpAndSettle();
    expect(find.byIcon(Icons.edit_outlined), findsOneWidget);
  });

  testWidgets('shopping tiles: long-press shows the threshold', (
    tester,
  ) async {
    await seed();
    await pumpScreen(tester, ShoppingScreen(repository: repo, now: () => at));

    await tester.longPress(find.text('Tape'));
    await tester.pumpAndSettle();
    expect(find.text('≤ 2 roll'), findsOneWidget);
    expect(find.textContaining('Office'), findsOneWidget);
    await tester.tap(find.byKey(const ValueKey<String>('item-info-open')));
    await tester.pumpAndSettle();
    expect(find.byIcon(Icons.edit_outlined), findsOneWidget);
  });

  testWidgets('with the keyboard up the grid shrinks instead of scrolling', (
    tester,
  ) async {
    for (var i = 0; i < 30; i++) {
      await repo.upsert(itemFixture(id: 'k$i', name: 'K$i'));
    }
    tester.view.viewInsets = const FakeViewPadding(bottom: 800);
    await pumpScreen(tester, ItemsScreen(repository: repo, now: () => at));
    await tester.showKeyboard(find.byType(TextField));
    await tester.pumpAndSettle();

    expect(tester.takeException(), isNull);
    final scrollables = find.byType(Scrollable).evaluate();
    for (final e in scrollables) {
      final state = (e as StatefulElement).state as ScrollableState;
      if (state.position.axis == Axis.vertical) {
        expect(state.position.maxScrollExtent, 0);
      }
    }
    expect(find.byType(TextField).hitTestable(), findsOneWidget);
  });

  testWidgets('switching segments back and forth keeps the grid', (
    tester,
  ) async {
    await seed();
    await pumpScreen(tester, ShoppingScreen(repository: repo, now: () => at));

    await tester.tap(find.text('To sell'));
    await tester.pumpAndSettle();
    expect(find.text('Lamp'), findsOneWidget);
    await tester.tap(find.text('To buy'));
    await tester.pumpAndSettle();

    expect(tester.takeException(), isNull);
    expect(find.text('Tape'), findsOneWidget);
  });
}
