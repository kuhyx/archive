import 'package:flutter/material.dart';
import 'package:home_inventory/data/item_repository.dart';
import 'package:home_inventory/models/adjustment.dart';
import 'package:home_inventory/models/item.dart';
import 'package:home_inventory/ui/item_tile.dart';
import 'package:home_inventory/ui/quantity_stepper.dart';
import 'package:home_inventory/ui/theme.dart';

String _date(DateTime d) =>
    '${d.year}-${d.month.toString().padLeft(2, '0')}-'
    '${d.day.toString().padLeft(2, '0')}';

Widget _fact(IconData icon, String value) =>
    ListTile(dense: true, leading: Icon(icon), title: Text(value));

/// Long-press sheet: what a grid tile leaves out, plus its quick actions.
Future<void> showItemInfoSheet(
  BuildContext context, {
  required ItemRepository repository,
  required Item item,
  required VoidCallback onOpen,
  DateTime Function()? now,
}) => showModalBottomSheet<void>(
  context: context,
  showDragHandle: true,
  isScrollControlled: true,
  builder: (sheet) => StreamBuilder<Item?>(
    stream: repository.watchItem(item.id),
    initialData: item,
    builder: (context, snapshot) {
      final live = snapshot.data ?? item;
      final threshold = live.lowStockAt;
      final bestBefore = live.bestBefore;
      final unit = live.unit.isEmpty ? '' : ' ${live.unit}';
      void open() {
        Navigator.of(sheet).pop();
        onOpen();
      }

      Future<void> adjust(double delta, AdjustmentSource source) =>
          repository.adjustQuantity(live.id, delta, source, now: now?.call());
      return SafeArea(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Row(
              children: [
                Expanded(
                  child: ItemTile(
                    item: live,
                    locationLabel: repository.locationLabelFor(live),
                    onTap: open,
                  ),
                ),
                IconButton(
                  key: const ValueKey<String>('item-info-open'),
                  onPressed: open,
                  icon: const Icon(Icons.open_in_new, semanticLabel: 'Open'),
                ),
              ],
            ),
            if (bestBefore != null)
              _fact(Icons.event_outlined, _date(bestBefore)),
            if (threshold != null)
              _fact(Icons.low_priority, '≤ ${formatQuantity(threshold)}$unit'),
            if (live.category.isNotEmpty)
              _fact(Icons.sell_outlined, live.category),
            Padding(
              padding: const EdgeInsets.all(AppSpacing.md),
              child: QuantityStepper(
                quantity: live.quantity,
                unit: live.unit,
                onUse: () => adjust(-1, AdjustmentSource.use),
                onRestock: () => adjust(1, AdjustmentSource.restock),
              ),
            ),
          ],
        ),
      );
    },
  ),
);
