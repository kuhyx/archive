import 'package:flutter/material.dart';
import 'package:home_inventory/models/location_tree.dart';
import 'package:home_inventory/ui/theme.dart';

/// Long-press sheet of a place: its total, then one row per action.
Future<void> showPlaceActions(
  BuildContext context,
  LocationTreeNode node,
  List<(IconData, String, VoidCallback)> actions,
) => showModalBottomSheet<void>(
  context: context,
  showDragHandle: true,
  isScrollControlled: true,
  builder: (sheet) => SafeArea(
    child: Column(
      mainAxisSize: MainAxisSize.min,
      children: [
        ListTile(
          title: Text(node.name),
          trailing: Text('${node.totalItemCount}'),
        ),
        const Divider(height: 1),
        for (final (icon, label, run) in actions)
          ListTile(
            leading: Icon(icon),
            title: Text(label),
            onTap: () {
              Navigator.of(sheet).pop();
              run();
            },
          ),
      ],
    ),
  ),
);

/// Sideways row: up, the open place, then the places inside it.
class LocationChipRow extends StatelessWidget {
  /// Creates the row.
  const LocationChipRow({
    required this.current,
    required this.parent,
    required this.children,
    required this.onSelect,
    required this.onActions,
    super.key,
  });

  /// The open place; null at the top.
  final LocationTreeNode? current;

  /// The open place's parent; null when that is the top.
  final LocationTreeNode? parent;

  /// Places one level down.
  final List<LocationTreeNode> children;

  /// Opens a place; null opens the top.
  final ValueChanged<String?> onSelect;

  /// Opens a place's action sheet.
  final ValueChanged<LocationTreeNode> onActions;

  Widget _chip(Widget chip, {VoidCallback? onLongPress}) => Padding(
    padding: const EdgeInsets.only(right: AppSpacing.sm),
    child: GestureDetector(onLongPress: onLongPress, child: chip),
  );

  @override
  Widget build(BuildContext context) {
    final open = current;
    final up = parent;
    return SingleChildScrollView(
      scrollDirection: Axis.horizontal,
      padding: const EdgeInsets.symmetric(horizontal: AppSpacing.md),
      child: Row(
        children: [
          if (open != null) ...[
            _chip(
              ActionChip(
                key: const ValueKey<String>('place-up'),
                avatar: const Icon(Icons.arrow_upward, semanticLabel: 'Up'),
                label: up == null
                    ? const Icon(Icons.home_outlined)
                    : Text(up.name),
                onPressed: () => onSelect(up?.id),
              ),
            ),
            _chip(
              InputChip(
                key: const ValueKey<String>('place-open'),
                selected: true,
                showCheckmark: false,
                label: Text(open.name),
                onPressed: () => onActions(open),
              ),
              onLongPress: () => onActions(open),
            ),
          ],
          for (final node in children)
            _chip(
              ActionChip(
                key: ValueKey<String>('place-${node.id}'),
                avatar: _CountAvatar(node.totalItemCount),
                label: Text(node.name),
                onPressed: () => onSelect(node.id),
              ),
              onLongPress: () => onActions(node),
            ),
        ],
      ),
    );
  }
}

/// The item count inside a chip's avatar circle.
///
/// The chip squeezes its avatar to about 20 dp, while [CircleAvatar]'s
/// default title style needs a 30 dp line. Laid out that small, the digit was
/// clipped to its top half on the phone. A compact one-line style, scaled
/// down further by [FittedBox] for long counts, keeps every glyph inside.
class _CountAvatar extends StatelessWidget {
  const _CountAvatar(this.count);

  final int count;

  @override
  Widget build(BuildContext context) => CircleAvatar(
    child: Padding(
      padding: const EdgeInsets.all(2),
      child: FittedBox(
        child: Text(
          '$count',
          style: const TextStyle(fontSize: 12, height: 1),
        ),
      ),
    ),
  );
}
