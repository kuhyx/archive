/// Habit-creation screen -- the app's done-criterion screen: "I create a
/// habit note on my phone and it guides me to fill behavior/time/location,
/// then renders the implementation-intention sentence."
library;

import 'dart:async';

import 'package:flutter/material.dart';
import 'package:habit_stack/models/habit.dart';
import 'package:habit_stack/services/habit_storage_service.dart';
import 'package:habit_stack/ui/theme.dart';
import 'package:uuid/uuid.dart';

/// Prompts for behavior, time, and location (or a habit-stacking anchor
/// instead), live-rendering the resulting implementation-intention
/// sentence as the user fills each field in.
///
/// Given a [habit], the same form edits it instead of creating a new one.
class HabitFormScreen extends StatefulWidget {
  /// Creates a [HabitFormScreen]; pass [habit] to edit it.
  const HabitFormScreen({super.key, this.habit});

  /// The habit being edited, or null to create a new one.
  final Habit? habit;

  @override
  State<HabitFormScreen> createState() => _HabitFormScreenState();
}

class _HabitFormScreenState extends State<HabitFormScreen> {
  final _behaviorController = TextEditingController();
  final _locationController = TextEditingController();

  /// The edited habit's real id, or one generated up-front (not on save),
  /// so [wouldCreateCycle] has a stable id to check candidates against.
  late final String _habitId = widget.habit?.id ?? const Uuid().v4();

  TimeOfDay? _time;
  String? _anchorHabitId;
  List<Habit> _existingHabits = const [];
  bool _loaded = false;
  bool _saving = false;

  bool get _editing => widget.habit != null;

  @override
  void initState() {
    super.initState();
    final habit = widget.habit;
    if (habit != null) {
      _behaviorController.text = habit.behavior;
      _locationController.text = habit.location;
      _time = _parseTime(habit.time);
    }
    unawaited(_loadHabits());
  }

  /// Parses `HH:mm`; anchored habits store `''`, which yields null.
  static TimeOfDay? _parseTime(String text) {
    final parts = text.split(':');
    if (parts.length != 2) return null;
    final hour = int.tryParse(parts[0]);
    final minute = int.tryParse(parts[1]);
    if (hour == null || minute == null) return null;
    return TimeOfDay(hour: hour, minute: minute);
  }

  @override
  void dispose() {
    _behaviorController.dispose();
    _locationController.dispose();
    super.dispose();
  }

  Future<void> _loadHabits() async {
    final habits = await HabitStorageService.instance.readHabits();
    if (!mounted) return;
    setState(() {
      _existingHabits = habits;
      _loaded = true;
      // Resolved only once the candidates exist: the dropdown asserts its
      // value is one of its items. An archived or missing anchor shows as
      // "None".
      final anchorId = widget.habit?.anchorHabitId;
      if (anchorId != null && _anchorCandidates.any((h) => h.id == anchorId)) {
        _anchorHabitId = anchorId;
      }
    });
  }

  List<Habit> get _anchorCandidates => _existingHabits
      .where((h) => !h.archived)
      .where((h) => !wouldCreateCycle(h.id, _habitId, _existingHabits))
      .toList();

  String get _timeText => _time == null
      ? ''
      : '${_time!.hour.toString().padLeft(2, '0')}:'
            '${_time!.minute.toString().padLeft(2, '0')}';

  Habit? get _anchor {
    final id = _anchorHabitId;
    if (id == null) return null;
    for (final h in _existingHabits) {
      if (h.id == id) return h;
    }
    return null;
  }

  String get _previewSentence {
    final draft = Habit(
      id: _habitId,
      behavior: _behaviorController.text.isEmpty
          ? '…'
          : _behaviorController.text,
      time: _timeText.isEmpty ? '--:--' : _timeText,
      location: _locationController.text.isEmpty
          ? '…'
          : _locationController.text,
      createdAt: DateTime.now(),
      anchorHabitId: _anchorHabitId,
    );
    return renderSentence(draft, anchor: _anchor);
  }

  Future<void> _pickTime() async {
    final picked = await showTimePicker(
      context: context,
      initialTime: _time ?? TimeOfDay.now(),
    );
    if (picked == null) return;
    setState(() => _time = picked);
  }

  bool get _canSave =>
      _behaviorController.text.trim().isNotEmpty &&
      (_anchorHabitId != null ||
          (_timeText.isNotEmpty && _locationController.text.trim().isNotEmpty));

  Future<void> _save() async {
    if (!_canSave || _saving) return;
    setState(() => _saving = true);
    final behavior = _behaviorController.text.trim();
    final location = _locationController.text.trim();
    final original = widget.habit;
    if (original != null) {
      await HabitStorageService.instance.updateHabit(
        original.copyWithEdit(
          behavior: behavior,
          time: _timeText,
          location: location,
          anchorHabitId: _anchorHabitId,
        ),
      );
    } else {
      await HabitStorageService.instance.addHabit(
        Habit(
          id: _habitId,
          behavior: behavior,
          time: _timeText,
          location: location,
          createdAt: DateTime.now(),
          anchorHabitId: _anchorHabitId,
        ),
      );
    }
    if (!mounted) return;
    Navigator.of(context).pop();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: Text(_editing ? 'Edit habit' : 'New habit')),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(AppSpacing.md),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            TextField(
              controller: _behaviorController,
              decoration: const InputDecoration(
                labelText: 'Behavior',
                helperText: '"I will..."',
              ),
              onChanged: (_) => setState(() {}),
            ),
            const SizedBox(height: AppSpacing.md),
            DropdownButtonFormField<String?>(
              // initialValue is read once; rebuild the field after the load
              // resolves an edited habit's anchor.
              key: ValueKey(_loaded),
              initialValue: _anchorHabitId,
              decoration: const InputDecoration(
                labelText: 'Stack after... (optional)',
              ),
              items: [
                const DropdownMenuItem<String?>(
                  child: Text('None -- use time + location instead'),
                ),
                for (final h in _anchorCandidates)
                  DropdownMenuItem<String?>(
                    value: h.id,
                    child: Text(h.behavior),
                  ),
              ],
              onChanged: (value) => setState(() => _anchorHabitId = value),
            ),
            if (_anchorHabitId == null) ...[
              const SizedBox(height: AppSpacing.md),
              Tooltip(
                message: 'Pick a time',
                child: OutlinedButton(
                  onPressed: _pickTime,
                  child: Text(_timeText.isEmpty ? 'At...' : 'At $_timeText'),
                ),
              ),
              const SizedBox(height: AppSpacing.md),
              TextField(
                controller: _locationController,
                decoration: const InputDecoration(labelText: 'Location'),
                onChanged: (_) => setState(() {}),
              ),
            ],
            // <= the 16px outer scroll padding above (rule 19).
            const SizedBox(height: AppSpacing.md),
            Text(
              _previewSentence,
              style: Theme.of(context).textTheme.titleMedium,
            ),
            const SizedBox(height: AppSpacing.md),
            FilledButton(
              onPressed: _canSave && !_saving ? _save : null,
              child: const Text('Save habit'),
            ),
          ],
        ),
      ),
    );
  }
}
