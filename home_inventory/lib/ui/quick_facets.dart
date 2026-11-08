import 'package:flutter/material.dart';
import 'package:home_inventory/models/freshness.dart';
import 'package:home_inventory/models/item.dart';
import 'package:home_inventory/models/item_filter.dart';
import 'package:home_inventory/ui/theme.dart';

const Set<StockState> _low = {StockState.low, StockState.out};
const Set<FreshnessState> _expiring = {
  FreshnessState.dueSoon,
  FreshnessState.expired,
};

/// One-tap toggles for the most used filter facets, in one sideways row.
class QuickFacets extends StatelessWidget {
  /// Creates the row.
  const QuickFacets({required this.filter, required this.onChanged, super.key});

  /// The filter now shown.
  final ItemFilter filter;

  /// Called with the toggled filter.
  final ValueChanged<ItemFilter> onChanged;

  Widget _chip(String label, {required bool on, required ItemFilter toggled}) =>
      Padding(
        padding: const EdgeInsets.only(right: AppSpacing.sm),
        child: FilterChip(
          label: Text(label),
          selected: on,
          onSelected: (_) => onChanged(toggled),
        ),
      );

  ItemFilter _flag(ItemFlag flag) => filter.copyWith(
    flags: filter.flags.contains(flag)
        ? (filter.flags.toSet()..remove(flag))
        : {...filter.flags, flag},
  );

  @override
  Widget build(BuildContext context) {
    final low = filter.stock.containsAll(_low) && filter.stock.length == 2;
    final expiring =
        filter.freshness.containsAll(_expiring) && filter.freshness.length == 2;
    return SingleChildScrollView(
      scrollDirection: Axis.horizontal,
      padding: const EdgeInsets.symmetric(horizontal: AppSpacing.md),
      child: Row(
        children: [
          _chip(
            'Low',
            on: low,
            toggled: filter.copyWith(stock: low ? const {} : _low),
          ),
          _chip(
            'Due soon',
            on: expiring,
            toggled: filter.copyWith(
              freshness: expiring ? const {} : _expiring,
            ),
          ),
          _chip(
            'Wanted',
            on: filter.flags.contains(ItemFlag.wanted),
            toggled: _flag(ItemFlag.wanted),
          ),
          _chip(
            'Sellable',
            on: filter.flags.contains(ItemFlag.sellable),
            toggled: _flag(ItemFlag.sellable),
          ),
        ],
      ),
    );
  }
}
