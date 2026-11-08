import 'package:flutter/material.dart';
import 'package:flutter/rendering.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:home_inventory/data/item_repository.dart';
import 'package:home_inventory/screens/home_shell.dart';
import 'package:home_inventory/screens/items_screen.dart';
import 'package:home_inventory/screens/locations_screen.dart';
import 'package:home_inventory/screens/shopping_screen.dart';

import '../support/builders.dart';
import '../support/pump.dart';

/// Every main tab fits one Pixel 6a screen: nothing scrolls vertically, the
/// overflow pages sideways, and the primary actions sit above the nav bar.
void main() {
  final at = DateTime.utc(2026, 7, 26);
  late ItemRepository repo;

  setUp(() async {
    repo = await ItemRepository.openInMemory();
  });

  tearDown(() async {
    await repo.close();
  });

  /// 20 rooms (each with two shelves) and 45 items: far more than one page.
  /// Every item is low on stock so the shopping list overflows too.
  Future<void> seed() async {
    final rooms = <String>[];
    for (var r = 0; r < 20; r++) {
      final room = await repo.createLocation(
        name: 'Room ${r.toString().padLeft(2, '0')}',
        now: at,
      );
      rooms.add(room.id);
      for (var s = 0; s < 2; s++) {
        await repo.createLocation(name: 'Shelf $s', parentId: room.id, now: at);
      }
    }
    for (var i = 0; i < 45; i++) {
      await repo.upsert(
        itemFixture(
          id: 'i$i',
          name: 'Item ${i.toString().padLeft(2, '0')}',
          quantity: 0,
          lowStockAt: 1,
          locationId: rooms[i % 2],
          createdAt: at.add(Duration(minutes: i)),
        ),
      );
    }
  }

  /// Pixel 6a: 1080x2400 px at 2.625 -> 411x914 dp, real insets in px.
  Future<void> pumpShell(WidgetTester tester) async {
    tester.view.physicalSize = const Size(1080, 2400);
    tester.view.devicePixelRatio = 2.625;
    const insets = FakeViewPadding(top: 132, bottom: 63);
    tester.view.padding = insets;
    tester.view.viewPadding = insets;
    addTearDown(tester.view.reset);
    await seed();
    await pumpApp(tester, HomeShell(repository: repo, now: () => at));
    await tester.pumpAndSettle();
  }

  Future<void> openTab(WidgetTester tester, String label) async {
    await tester.tap(
      find.descendant(
        of: find.byType(NavigationBar),
        matching: find.text(label),
      ),
    );
    await tester.pumpAndSettle();
  }

  void expectNoVerticalScroll(WidgetTester tester, Type screen) {
    final scrollables = find.descendant(
      of: find.byType(screen),
      matching: find.byType(Scrollable),
    );
    for (final e in scrollables.evaluate()) {
      final state = (e as StatefulElement).state as ScrollableState;
      if (axisDirectionToAxis(state.widget.axisDirection) != Axis.vertical) {
        continue;
      }
      expect(
        state.position.maxScrollExtent,
        0,
        reason: 'a vertical scrollable in $screen overflows',
      );
    }
  }

  /// On screen below the status bar, above the nav bar, and the hit test at
  /// its centre reaches it rather than something drawn over it.
  void expectReachable(WidgetTester tester, Finder target) {
    expect(target, findsWidgets);
    final first = target.first;
    final rect = tester.getRect(first);
    final navTop = tester.getTopLeft(find.byType(NavigationBar)).dy;
    final statusBar = tester.view.padding.top / tester.view.devicePixelRatio;
    expect(rect.top, greaterThanOrEqualTo(statusBar), reason: '$target top');
    expect(rect.bottom, lessThanOrEqualTo(navTop), reason: '$target bottom');
    final box = tester.renderObject(first);
    final path = tester.hitTestOnBinding(rect.center).path;
    expect(
      path.any((entry) => entry.target == box),
      isTrue,
      reason: '$target is covered',
    );
  }

  Set<String> visibleItemNames(WidgetTester tester) {
    final screen = tester.view.physicalSize / tester.view.devicePixelRatio;
    return {
      for (final e in find.textContaining(RegExp(r'^Item \d+$')).evaluate())
        if ((Offset.zero & screen).contains(
          tester.getCenter(find.byWidget(e.widget)),
        ))
          (e.widget as Text).data!,
    };
  }

  testWidgets('items: tile grid fits, pages sideways, actions reachable', (
    tester,
  ) async {
    await pumpShell(tester);

    expectNoVerticalScroll(tester, ItemsScreen);
    expectReachable(tester, find.byTooltip('Add an item'));
    expectReachable(tester, find.byType(TextField));
    expectReachable(tester, find.byType(FilterChip));
    final firstPage = visibleItemNames(tester);
    expect(firstPage.length, greaterThanOrEqualTo(9));
    expectReachable(tester, find.text(firstPage.first));

    await tester.fling(find.text(firstPage.first), const Offset(-400, 0), 1000);
    await tester.pumpAndSettle();
    final secondPage = visibleItemNames(tester);
    expect(secondPage, isNotEmpty);
    expect(secondPage.intersection(firstPage), isEmpty);
  });

  testWidgets('locations: place chips and item grid fit, add reachable', (
    tester,
  ) async {
    await pumpShell(tester);
    await openTab(tester, 'Locations');

    expectNoVerticalScroll(tester, LocationsScreen);
    expectReachable(tester, find.byTooltip('Add a room'));
    expectReachable(tester, find.widgetWithText(ActionChip, 'Room 00'));

    await tester.tap(find.text('Room 00'));
    await tester.pumpAndSettle();
    expectNoVerticalScroll(tester, LocationsScreen);
    expect(visibleItemNames(tester).length, greaterThanOrEqualTo(9));
    expectReachable(tester, find.text(visibleItemNames(tester).first));
  });

  testWidgets('shopping: two segments, check tiles fit, bought reachable', (
    tester,
  ) async {
    await pumpShell(tester);
    await openTab(tester, 'Shopping');

    expectNoVerticalScroll(tester, ShoppingScreen);
    expect(find.byType(SegmentedButton<bool>), findsOneWidget);
    expectReachable(tester, find.text('To sell'));
    expectReachable(tester, find.byTooltip('Bought one'));
    expect(visibleItemNames(tester).length, greaterThanOrEqualTo(9));
  });
}
