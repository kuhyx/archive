import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:home_inventory/data/item_repository.dart';
import 'package:home_inventory/screens/locations_screen.dart';

import '../support/builders.dart';
import '../support/pump.dart';

void main() {
  final now = DateTime.utc(2026, 8, 5);
  late ItemRepository repo;

  setUp(() async {
    repo = await ItemRepository.openInMemory();
  });

  tearDown(() async {
    await repo.close();
  });

  /// Which place the screen asked the shell to show.
  final selections = <String>[];

  setUp(selections.clear);

  Future<void> pumpLocations(WidgetTester tester) async {
    await pumpApp(
      tester,
      LocationsScreen(
        repository: repo,
        onSelect: selections.add,
        now: () => now,
      ),
    );
    await tester.pump();
  }

  testWidgets('shows the empty state with nothing filed', (tester) async {
    await pumpLocations(tester);

    expect(find.text('No locations yet'), findsOneWidget);
  });
  testWidgets('lists places with their item counts', (tester) async {
    final office = await repo.createLocation(name: 'Office', now: now);
    final kitchen = await repo.createLocation(name: 'Kitchen', now: now);
    await repo.upsert(itemFixture(id: 'a', locationId: office.id));
    await repo.upsert(itemFixture(id: 'b', locationId: office.id));
    await repo.upsert(itemFixture(id: 'c', locationId: kitchen.id));

    await pumpLocations(tester);

    expect(find.text('Office'), findsOneWidget);
    expect(find.text('2'), findsOneWidget);
    expect(find.text('Kitchen'), findsOneWidget);
    expect(find.text('1'), findsOneWidget);
  });
  testWidgets('a place with no items still shows', (tester) async {
    await repo.createLocation(name: 'Garaż', now: now);

    await pumpLocations(tester);

    expect(find.text('Garaż'), findsOneWidget);
    expect(find.text('0'), findsOneWidget);
  });
  testWidgets('children stay hidden until the parent is expanded', (
    tester,
  ) async {
    final office = await repo.createLocation(name: 'Office', now: now);
    await repo.createLocation(name: 'Drawer 2', parentId: office.id, now: now);
    await pumpLocations(tester);

    expect(find.text('Drawer 2'), findsNothing);

    await tester.tap(find.text('Office'));
    await tester.pumpAndSettle();

    expect(find.text('Drawer 2'), findsOneWidget);
  });
  testWidgets('up goes back a level, then to the top', (tester) async {
    final office = await repo.createLocation(name: 'Office', now: now);
    final drawer = await repo.createLocation(
      name: 'Drawer 2',
      parentId: office.id,
      now: now,
    );
    await repo.createLocation(name: 'Tray', parentId: drawer.id, now: now);
    await pumpLocations(tester);

    await tester.tap(find.text('Office'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Drawer 2'));
    await tester.pumpAndSettle();
    expect(find.text('Tray'), findsOneWidget);

    await tester.tap(find.byKey(const ValueKey<String>('place-up')));
    await tester.pumpAndSettle();
    expect(find.text('Tray'), findsNothing);
    expect(find.text('Drawer 2'), findsOneWidget);

    await tester.tap(find.byKey(const ValueKey<String>('place-up')));
    await tester.pumpAndSettle();
    expect(find.text('Drawer 2'), findsNothing);
    expect(find.byKey(const ValueKey<String>('place-up')), findsNothing);
  });
  testWidgets('nests as deep as the user likes', (tester) async {
    final l1 = await repo.createLocation(name: 'korytarz', now: now);
    final l2 = await repo.createLocation(
      name: 'szafka z lewej',
      parentId: l1.id,
      now: now,
    );
    final l3 = await repo.createLocation(
      name: 'najwyższa półka',
      parentId: l2.id,
      now: now,
    );
    await repo.createLocation(
      name: 'sekcja przy drzwiach',
      parentId: l3.id,
      now: now,
    );
    await pumpLocations(tester);

    for (final name in ['korytarz', 'szafka z lewej', 'najwyższa półka']) {
      await tester.tap(find.text(name));
      await tester.pumpAndSettle();
    }

    expect(find.text('sekcja przy drzwiach'), findsOneWidget);
  });
  testWidgets('show everything here selects the place', (tester) async {
    final office = await repo.createLocation(name: 'Office', now: now);
    await pumpLocations(tester);

    await tester.longPress(find.text('Office'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Show everything here'));
    await tester.pumpAndSettle();

    expect(selections, [office.id]);
  });
  testWidgets('tapping the open place offers its actions', (tester) async {
    await repo.createLocation(name: 'Office', now: now);
    await pumpLocations(tester);

    await tester.tap(find.text('Office'));
    await tester.pumpAndSettle();
    await tester.tap(find.byKey(const ValueKey<String>('place-open')));
    await tester.pumpAndSettle();
    expect(find.text('Show everything here'), findsOneWidget);

    await tester.tapAt(const Offset(10, 10));
    await tester.pumpAndSettle();
    await tester.longPress(find.byKey(const ValueKey<String>('place-open')));
    await tester.pumpAndSettle();
    expect(find.text('Show everything here'), findsOneWidget);
  });
  testWidgets('the grid shows what is filed directly in the open place', (
    tester,
  ) async {
    final office = await repo.createLocation(name: 'Office', now: now);
    final drawer = await repo.createLocation(
      name: 'Drawer',
      parentId: office.id,
      now: now,
    );
    await repo.upsert(
      itemFixture(id: 'a', name: 'Stapler', locationId: office.id),
    );
    await repo.upsert(
      itemFixture(id: 'b', name: 'Cable', locationId: drawer.id),
    );
    await repo.upsert(itemFixture(id: 'c', name: 'Flour'));
    await pumpLocations(tester);
    await tester.pumpAndSettle();

    expect(find.text('Flour'), findsOneWidget);
    expect(find.text('Stapler'), findsNothing);

    await tester.tap(find.text('Office'));
    await tester.pumpAndSettle();

    expect(find.text('Stapler'), findsOneWidget);
    expect(find.text('Cable'), findsNothing);
    expect(find.text('Flour'), findsNothing);
  });
  testWidgets('a tile opens the item; a long-press shows where it is', (
    tester,
  ) async {
    final office = await repo.createLocation(name: 'Office', now: now);
    await repo.upsert(
      itemFixture(id: 'a', name: 'Stapler', locationId: office.id),
    );
    await pumpLocations(tester);
    await tester.tap(find.text('Office'));
    await tester.pumpAndSettle();

    await tester.longPress(find.text('Stapler'));
    await tester.pumpAndSettle();
    expect(find.textContaining('Office'), findsWidgets);
    await tester.tap(find.byKey(const ValueKey<String>('item-info-open')));
    await tester.pumpAndSettle();
    expect(find.byIcon(Icons.edit_outlined), findsOneWidget);

    await tester.pageBack();
    await tester.pumpAndSettle();
    await tester.tap(find.text('Stapler'));
    await tester.pumpAndSettle();
    expect(find.byIcon(Icons.edit_outlined), findsOneWidget);
  });

  testWidgets('the grid comes back after the last room goes and returns', (
    tester,
  ) async {
    final office = await repo.createLocation(name: 'Office', now: now);
    await repo.upsert(itemFixture(id: 'c', name: 'Flour'));
    await pumpLocations(tester);
    await tester.pumpAndSettle();

    await repo.deleteLocation(office.id);
    await tester.pumpAndSettle();
    expect(find.text('No locations yet'), findsOneWidget);
    await repo.createLocation(name: 'Shed', now: now);
    await tester.pumpAndSettle();

    expect(tester.takeException(), isNull);
    expect(find.text('Flour'), findsOneWidget);
  });
}
