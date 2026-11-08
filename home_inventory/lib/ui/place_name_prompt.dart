import 'package:flutter/material.dart';
import 'package:home_inventory/data/item_repository.dart';

/// Asks for a place name unique among [parentId]'s children; null on cancel.
Future<String?> promptForPlaceName(
  BuildContext context, {
  required ItemRepository repository,
  required String title,
  required String? parentId,
  String? initial,
  String? ignoringId,
}) {
  final controller = TextEditingController(text: initial ?? '');
  final formKey = GlobalKey<FormState>();
  return showDialog<String>(
    context: context,
    builder: (context) => AlertDialog(
      title: Text(title),
      content: Form(
        key: formKey,
        child: TextFormField(
          controller: controller,
          autofocus: true,
          decoration: const InputDecoration(labelText: 'Name'),
          validator: (value) {
            final name = (value ?? '').trim();
            if (name.isEmpty) return 'Give it a name';
            // Sibling names must stay unique: ids are derived from
            // (parent, folded name), so two "Shelf" rows under one cupboard
            // would collapse onto a single record.
            if (repository.hasChildNamed(
              parentId,
              name,
              ignoringId: ignoringId,
            )) {
              return 'There is already a "$name" here';
            }
            return null;
          },
        ),
      ),
      actions: [
        TextButton(
          onPressed: () => Navigator.of(context).pop(),
          child: const Text('Cancel'),
        ),
        FilledButton(
          onPressed: () {
            if (formKey.currentState?.validate() ?? false) {
              Navigator.of(context).pop(controller.text.trim());
            }
          },
          child: const Text('Save'),
        ),
      ],
    ),
  );
}
