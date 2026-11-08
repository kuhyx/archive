/// "Where is it?" — the place tree, at any depth.
library;

import 'dart:async';

import 'package:flutter/material.dart';
import 'package:home_inventory/data/item_repository.dart';
import 'package:home_inventory/models/item.dart';
import 'package:home_inventory/models/item_filter.dart';
import 'package:home_inventory/models/location_tree.dart';
import 'package:home_inventory/screens/item_detail_screen.dart';
import 'package:home_inventory/ui/empty_state.dart';
import 'package:home_inventory/ui/item_grid_tile.dart';
import 'package:home_inventory/ui/item_info_sheet.dart';
import 'package:home_inventory/ui/location_chip_row.dart';
import 'package:home_inventory/ui/location_picker.dart';
import 'package:home_inventory/ui/place_name_prompt.dart';

/// Browsable map of the house, nested as deeply as the user likes.
class LocationsScreen extends StatefulWidget {
  /// Creates the locations screen.
  const LocationsScreen({
    required this.repository,
    required this.onSelect,
    this.now,
    super.key,
  });

  /// Source of the tree, and the target of every edit.
  final ItemRepository repository;

  /// Called with the tapped place id. The shell turns it into a filtered
  /// items list covering that place and everything inside it.
  final void Function(String locationId) onSelect;

  /// Injectable clock, so tests need not depend on wall time.
  final DateTime Function()? now;

  @override
  State<LocationsScreen> createState() => _LocationsScreenState();
}

class _LocationsScreenState extends State<LocationsScreen> {
  String? _selectedId;
  late final Stream<List<LocationTreeNode>> _tree = widget.repository
      .watchLocationTree();
  late final Stream<List<Item>> _items = widget.repository.watchItems(
    sort: ItemSort.nameAsc,
  );

  DateTime _now() => (widget.now ?? DateTime.now)();

  Future<void> _addPlace({String? parentId}) async {
    final name = await promptForPlaceName(
      context,
      repository: widget.repository,
      title: parentId == null ? 'New room' : 'New place inside',
      parentId: parentId,
    );
    if (name == null) return;
    await widget.repository.createLocation(
      name: name,
      parentId: parentId,
      now: _now(),
    );
    // Opening the parent is the only way the user sees what they just made.
    if (parentId != null) setState(() => _selectedId = parentId);
  }

  Future<void> _rename(LocationTreeNode node) async {
    final name = await promptForPlaceName(
      context,
      repository: widget.repository,
      title: 'Rename',
      parentId: node.location.parentId,
      initial: node.name,
      ignoringId: node.id,
    );
    if (name == null) return;
    await widget.repository.renameLocation(node.id, name, now: _now());
  }

  Future<void> _move(LocationTreeNode node) async {
    final target = await showLocationPicker(
      context,
      repository: widget.repository,
      title: 'Move "${node.name}" to',
      // Its own subtree cannot host it; offering the choice only to reject it
      // is worse than not offering it.
      excludeSubtreeOf: node.id,
    );
    if (target == null) return;
    final moved = await widget.repository.moveLocation(
      node.id,
      target.id,
      now: _now(),
    );
    if (!moved && mounted) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('That would put a place inside itself.')),
      );
    }
  }

  Future<void> _delete(LocationTreeNode node) async {
    final count = node.totalItemCount;
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: Text('Delete "${node.name}"?'),
        content: Text(
          count == 0
              ? 'Nothing is filed here.'
              : 'Anything inside stays, and moves up a level. '
                    '$count ${count == 1 ? 'item' : 'items'} '
                    'will show as unfiled.',
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(context).pop(false),
            child: const Text('Cancel'),
          ),
          FilledButton(
            onPressed: () => Navigator.of(context).pop(true),
            child: const Text('Delete'),
          ),
        ],
      ),
    );
    if (confirmed ?? false) {
      await widget.repository.deleteLocation(node.id);
    }
  }

  Future<void> _open(Item item) => Navigator.of(context).push(
    MaterialPageRoute<void>(
      builder: (_) => ItemDetailScreen(
        repository: widget.repository,
        itemId: item.id,
        now: widget.now,
      ),
    ),
  );

  Future<void> _actions(LocationTreeNode node) =>
      showPlaceActions(context, node, [
        (
          Icons.arrow_forward,
          'Show everything here',
          () => widget.onSelect(node.id),
        ),
        (
          Icons.add,
          'Add a place inside',
          () => unawaited(_addPlace(parentId: node.id)),
        ),
        (Icons.edit_outlined, 'Rename', () => unawaited(_rename(node))),
        (Icons.drive_file_move_outline, 'Move', () => unawaited(_move(node))),
        (Icons.delete_outline, 'Delete', () => unawaited(_delete(node))),
      ]);

  Widget _body(List<LocationTreeNode> roots, List<Item> items) {
    final index = <String, LocationTreeNode>{};
    void walk(List<LocationTreeNode> nodes) {
      for (final node in nodes) {
        index[node.id] = node;
        walk(node.children);
      }
    }

    walk(roots);
    final current = index[_selectedId];
    final parentId = current?.location.parentId;
    return Column(
      children: [
        LocationChipRow(
          current: current,
          parent: parentId == null ? null : index[parentId],
          children: current?.children ?? roots,
          onSelect: (id) => setState(() => _selectedId = id),
          onActions: (node) => unawaited(_actions(node)),
        ),
        Expanded(
          child: buildItemGrid(
            context,
            [
              for (final item in items)
                if (current == null
                    ? !index.containsKey(item.locationId)
                    : item.locationId == current.id)
                  item,
            ],
            bottomGap: kFabGap,
            onOpen: _open,
            onInfo: (item) => showItemInfoSheet(
              context,
              repository: widget.repository,
              item: item,
              now: widget.now,
              onOpen: () => _open(item),
            ),
          ),
        ),
      ],
    );
  }

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(title: const Text('Locations')),
    floatingActionButton: FloatingActionButton(
      onPressed: _addPlace,
      tooltip: 'Add a room',
      child: const Icon(Icons.add),
    ),
    // Both builders stay mounted: each stream allows one listener only.
    body: StreamBuilder<List<Item>>(
      stream: _items,
      builder: (context, items) => StreamBuilder<List<LocationTreeNode>>(
        stream: _tree,
        builder: (context, snapshot) {
          final roots = snapshot.data ?? const <LocationTreeNode>[];
          if (roots.isEmpty) {
            return const EmptyState(
              icon: Icons.room_preferences_outlined,
              title: 'No locations yet',
              message: 'Tap + to add a room. It can stay empty.',
            );
          }
          return _body(roots, items.data ?? const <Item>[]);
        },
      ),
    ),
  );
}
