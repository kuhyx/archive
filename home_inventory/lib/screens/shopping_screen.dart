/// "What do I need, and what can I sell?"
library;

import 'package:flutter/material.dart';
import 'package:home_inventory/data/item_repository.dart';
import 'package:home_inventory/models/adjustment.dart';
import 'package:home_inventory/models/item.dart';
import 'package:home_inventory/screens/item_detail_screen.dart';
import 'package:home_inventory/ui/empty_state.dart';
import 'package:home_inventory/ui/item_grid_tile.dart';
import 'package:home_inventory/ui/item_info_sheet.dart';

/// Things to buy, or things to sell, one segment at a time.
class ShoppingScreen extends StatefulWidget {
  /// Creates the shopping screen.
  const ShoppingScreen({required this.repository, this.now, super.key});

  /// Store to read and restock through.
  final ItemRepository repository;

  /// Injectable clock, so a restock's timestamp is controllable in tests.
  final DateTime Function()? now;

  @override
  State<ShoppingScreen> createState() => _ShoppingScreenState();
}

class _ShoppingScreenState extends State<ShoppingScreen> {
  var _buying = true;
  late Stream<List<Item>> _stream = widget.repository.watchToBuy();

  Future<void> _open(Item item) => Navigator.of(context).push(
    MaterialPageRoute<void>(
      builder: (_) => ItemDetailScreen(
        repository: widget.repository,
        itemId: item.id,
        now: widget.now,
      ),
    ),
  );

  /// Records buying one more of [item], without leaving the list.
  ///
  /// One unit per tap rather than "top up to the threshold": the threshold is
  /// what counts as *enough*, not what was in the bag, and a wrong guess here
  /// writes a permanent adjustment record. Tapping twice is cheap; the detail
  /// screen takes an exact number.
  Future<void> _bought(Item item) async {
    final messenger = ScaffoldMessenger.of(context);
    await widget.repository.adjustQuantity(
      item.id,
      1,
      AdjustmentSource.restock,
      now: widget.now?.call(),
    );
    messenger
      ..clearSnackBars()
      ..showSnackBar(
        SnackBar(
          content: Text('Bought 1 ${item.name}'),
          action: SnackBarAction(
            label: 'Undo',
            // A correction, not a negative restock: this reverses a bookkeeping
            // mistake rather than describing a return to the shop. Neither
            // source feeds the consumption rate, so the pair cancels cleanly.
            onPressed: () => widget.repository.adjustQuantity(
              item.id,
              -1,
              AdjustmentSource.correction,
              now: widget.now?.call(),
            ),
          ),
        ),
      );
  }

  Widget _grid(List<Item> items) => buildItemGrid(
    context,
    items,
    onOpen: _open,
    onInfo: (item) => showItemInfoSheet(
      context,
      repository: widget.repository,
      item: item,
      now: widget.now,
      onOpen: () => _open(item),
    ),
    actionFor: _buying
        ? (item) => IconButton(
            onPressed: () => _bought(item),
            icon: const Icon(Icons.add_shopping_cart),
            tooltip: 'Bought one',
          )
        : null,
  );

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(title: const Text('Shopping')),
    body: Column(
      children: [
        SegmentedButton<bool>(
          segments: const [
            ButtonSegment(value: true, label: Text('To buy')),
            ButtonSegment(value: false, label: Text('To sell')),
          ],
          selected: {_buying},
          onSelectionChanged: (picked) => setState(() {
            _buying = picked.single;
            _stream = _buying
                ? widget.repository.watchToBuy()
                : widget.repository.watchSellable();
          }),
        ),
        Expanded(
          child: StreamBuilder<List<Item>>(
            key: ValueKey<bool>(_buying),
            stream: _stream,
            builder: (context, snapshot) {
              final items = snapshot.data ?? const <Item>[];
              if (items.isNotEmpty) return _grid(items);
              return _buying
                  ? const EmptyState(
                      icon: Icons.shopping_cart_outlined,
                      title: 'Nothing to buy',
                      message:
                          'Everything is above its threshold, and nothing is '
                          'marked as wanted.',
                    )
                  : const EmptyState(
                      icon: Icons.sell_outlined,
                      title: 'Nothing to sell',
                      message:
                          'Mark an item as sellable and it will show up here.',
                    );
            },
          ),
        ),
      ],
    ),
  );
}
