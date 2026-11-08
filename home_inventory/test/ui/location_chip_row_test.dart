import 'package:flutter/material.dart';
import 'package:flutter/rendering.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:home_inventory/models/location_tree.dart';
import 'package:home_inventory/ui/location_chip_row.dart';

import '../support/builders.dart';
import '../support/pump.dart';

/// The item count on a place chip must sit wholly inside its circle: on the
/// Pixel 6a the theme-sized digit overflowed the chip's avatar slot and was
/// drawn half-clipped.
void main() {
  LocationTreeNode node(String id, int count) => LocationTreeNode(
    location: locationFixture(id: id, name: 'Place $id'),
    children: const [],
    directItemCount: count,
    totalItemCount: count,
    depth: 0,
  );

  for (final scale in [1.0, 1.3]) {
    testWidgets('count digits fit their circle at text scale $scale', (
      tester,
    ) async {
      tester.view.physicalSize = const Size(1080, 2400);
      tester.view.devicePixelRatio = 2.625;
      addTearDown(tester.view.reset);
      await pumpApp(
        tester,
        MediaQuery(
          data: MediaQueryData(textScaler: TextScaler.linear(scale)),
          child: Scaffold(
            body: LocationChipRow(
              current: null,
              parent: null,
              children: [node('a', 0), node('b', 25), node('c', 125)],
              onSelect: (_) {},
              onActions: (_) {},
            ),
          ),
        ),
      );
      for (final count in ['0', '25', '125']) {
        // The circle squeezes the text's box; a paragraph laid out smaller
        // than its own glyphs clips them, which is what showed on the phone.
        final para = tester.renderObject<RenderParagraph>(find.text(count));
        final needW = para.getMaxIntrinsicWidth(double.infinity);
        final needH = para.getMinIntrinsicHeight(needW);
        expect(
          needW <= para.size.width + 0.01 && needH <= para.size.height + 0.01,
          isTrue,
          reason:
              'count $count needs ${needW}x$needH but is laid out at '
              '${para.size}: its glyphs get clipped',
        );
      }
    });
  }
}
