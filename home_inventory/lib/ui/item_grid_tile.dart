import 'package:design_system/design_system.dart' show FitGrid;
import 'package:flutter/material.dart';
import 'package:home_inventory/models/item.dart';
import 'package:home_inventory/ui/freshness_badge.dart';
import 'package:home_inventory/ui/stock_badge.dart';
import 'package:home_inventory/ui/theme.dart';

const double _labelPad = AppSpacing.xs;

/// Keeps the last row clear of a floating action button.
const double kFabGap = 56 + AppSpacing.md;

TextStyle? _labelStyle(BuildContext context) =>
    Theme.of(context).textTheme.labelLarge;

/// One label line at the user's text scale, measured: the device font decides.
double itemGridLabelHeight(BuildContext context) {
  final painter = TextPainter(
    text: TextSpan(text: 'Ag', style: _labelStyle(context)),
    textDirection: TextDirection.ltr,
    textScaler: MediaQuery.textScalerOf(context),
    maxLines: 1,
  )..layout();
  final height = painter.height;
  painter.dispose();
  return height + 2 * _labelPad;
}

/// [items] three across, paged sideways so a tab never scrolls down.
Widget buildItemGrid(
  BuildContext context,
  List<Item> items, {
  required ValueChanged<Item> onOpen,
  required ValueChanged<Item> onInfo,
  Widget Function(Item item)? actionFor,
  double bottomGap = 0,
}) {
  final labelHeight = itemGridLabelHeight(context);
  return FitGrid(
    itemCount: items.length,
    labelHeight: labelHeight,
    padding: EdgeInsets.fromLTRB(
      AppSpacing.md,
      AppSpacing.sm,
      AppSpacing.md,
      AppSpacing.sm + bottomGap,
    ),
    itemBuilder: (context, index) {
      final item = items[index];
      return ItemGridTile(
        key: ValueKey<String>('item-tile-${item.id}'),
        item: item,
        labelHeight: labelHeight,
        onTap: () => onOpen(item),
        onLongPress: () => onInfo(item),
        action: actionFor?.call(item),
      );
    },
  );
}

/// Grid cell: amount and warnings as the square, the name on one line below.
class ItemGridTile extends StatelessWidget {
  /// Creates the tile.
  const ItemGridTile({
    required this.item,
    required this.labelHeight,
    required this.onTap,
    required this.onLongPress,
    this.action,
    super.key,
  });

  /// The item shown.
  final Item item;

  /// From [itemGridLabelHeight].
  final double labelHeight;

  /// Opens the item.
  final VoidCallback onTap;

  /// Opens the info sheet.
  final VoidCallback onLongPress;

  /// Optional one-tap action in the square's corner.
  final Widget? action;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final freshness = item.freshnessAt(DateTime.now());
    final quantity = item.unit.isEmpty
        ? formatQuantity(item.quantity)
        : '${formatQuantity(item.quantity)} ${item.unit}';
    return Card(
      margin: EdgeInsets.zero,
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: onTap,
        onLongPress: onLongPress,
        child: Column(
          children: [
            Expanded(
              child: Stack(
                children: [
                  Center(
                    child: Padding(
                      padding: const EdgeInsets.all(AppSpacing.sm),
                      child: FittedBox(
                        fit: BoxFit.scaleDown,
                        child: Text(
                          quantity,
                          style: theme.textTheme.headlineSmall,
                        ),
                      ),
                    ),
                  ),
                  Positioned(
                    left: AppSpacing.xs,
                    bottom: AppSpacing.xs,
                    child: Row(
                      children: [
                        if (freshness != null) ...[
                          FreshnessBadge(freshness: freshness),
                          const SizedBox(width: AppSpacing.xs),
                        ],
                        StockBadge(state: item.stockState),
                      ],
                    ),
                  ),
                  if (action case final action?)
                    Positioned(top: 0, right: 0, child: action),
                ],
              ),
            ),
            SizedBox(
              height: labelHeight,
              width: double.infinity,
              child: Padding(
                padding: const EdgeInsets.symmetric(
                  horizontal: AppSpacing.sm,
                  vertical: _labelPad,
                ),
                child: Text(
                  item.name,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  textAlign: TextAlign.center,
                  style: _labelStyle(context),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
