import 'dart:convert';
import 'dart:io';

import 'package:flutter_test/flutter_test.dart';
import 'package:habit_stack/models/habit.dart';
import 'package:habit_stack/services/document_store.dart';
import 'package:habit_stack/services/habit_storage_service.dart';

void main() {
  late InMemoryDocumentStore store;

  setUp(() async {
    store = InMemoryDocumentStore();
    HabitStorageService.resetForTesting(store: store);
  });

  tearDown(() async {
    HabitStorageService.resetForTesting();
  });

  Habit habit({String id = 'h1', String? anchorHabitId}) => Habit(
    id: id,
    behavior: 'meditate',
    time: '07:00',
    location: 'bedroom',
    createdAt: DateTime(2026, 1, 1),
    anchorHabitId: anchorHabitId,
  );

  group('readHabits', () {
    test('returns an empty list when no file exists yet', () async {
      expect(await HabitStorageService.instance.readHabits(), isEmpty);
    });

    test('returns an empty list for unparsable JSON', () async {
      await store.write('habits', 'not json');
      expect(await HabitStorageService.instance.readHabits(), isEmpty);
    });

    test('returns an empty list when the JSON root is not a list', () async {
      await store.write('habits', '{}');
      expect(await HabitStorageService.instance.readHabits(), isEmpty);
    });
  });

  group('addHabit / writeHabits', () {
    test('addHabit appends and readHabits round-trips it', () async {
      await HabitStorageService.instance.addHabit(habit());
      final habits = await HabitStorageService.instance.readHabits();
      expect(habits.single.id, 'h1');
    });

    test('two added habits both persist', () async {
      await HabitStorageService.instance.addHabit(habit(id: 'h1'));
      await HabitStorageService.instance.addHabit(habit(id: 'h2'));
      final habits = await HabitStorageService.instance.readHabits();
      expect(habits.map((h) => h.id), ['h1', 'h2']);
    });
  });

  group('archiveHabit', () {
    test('marks the matching habit archived, others untouched', () async {
      await HabitStorageService.instance.addHabit(habit(id: 'h1'));
      await HabitStorageService.instance.addHabit(habit(id: 'h2'));
      await HabitStorageService.instance.archiveHabit('h1');
      final habits = await HabitStorageService.instance.readHabits();
      expect(habits.firstWhere((h) => h.id == 'h1').archived, isTrue);
      expect(habits.firstWhere((h) => h.id == 'h2').archived, isFalse);
    });

    test('does not re-archive an already-archived habit', () async {
      await HabitStorageService.instance.addHabit(
        habit(id: 'h1').copyWithArchived(),
      );
      await HabitStorageService.instance.archiveHabit('h1');
      // No error; still archived.
      final habits = await HabitStorageService.instance.readHabits();
      expect(habits.single.archived, isTrue);
    });

    test('silently does nothing for an unknown id', () async {
      await HabitStorageService.instance.addHabit(habit(id: 'h1'));
      await HabitStorageService.instance.archiveHabit('no-such-id');
      final habits = await HabitStorageService.instance.readHabits();
      expect(habits.single.archived, isFalse);
    });
  });

  group('updateHabit', () {
    test(
      'replaces the matching habit in place, keeping its position',
      () async {
        final svc = HabitStorageService.instance;
        await svc.addHabit(habit(id: 'h1'));
        await svc.addHabit(habit(id: 'h2'));
        await svc.addHabit(habit(id: 'h3'));
        final edited = habit(id: 'h2').copyWithEdit(
          behavior: 'stretch',
          time: '08:30',
          location: 'garden',
          anchorHabitId: null,
        );
        await svc.updateHabit(edited);
        final habits = await svc.readHabits();
        expect(habits.map((h) => h.id), ['h1', 'h2', 'h3']);
        expect(habits[1], edited);
        expect(habits[0], habit(id: 'h1'));
        expect(habits[2], habit(id: 'h3'));
      },
    );

    test('silently does nothing and never creates for an unknown id', () async {
      final svc = HabitStorageService.instance;
      await svc.addHabit(habit(id: 'h1'));
      await svc.updateHabit(habit(id: 'no-such-id'));
      final habits = await svc.readHabits();
      expect(habits.map((h) => h.id), ['h1']);
    });

    test('does not create a habit when the store is empty', () async {
      await HabitStorageService.instance.updateHabit(habit(id: 'h1'));
      expect(await HabitStorageService.instance.readHabits(), isEmpty);
    });

    test('an archived entry stays archived when edited', () async {
      final svc = HabitStorageService.instance;
      final archived = habit(id: 'h1').copyWithArchived();
      await svc.addHabit(archived);
      await svc.updateHabit(
        archived.copyWithEdit(
          behavior: 'x',
          time: '09:00',
          location: 'y',
          anchorHabitId: null,
        ),
      );
      final stored = (await svc.readHabits()).single;
      expect(stored.archived, isTrue);
      expect(stored.behavior, 'x');
    });
  });

  group('readCompletions', () {
    test('returns an empty map when no file exists yet', () async {
      expect(await HabitStorageService.instance.readCompletions(), isEmpty);
    });

    test('returns an empty map for unparsable JSON', () async {
      await store.write('completions', 'not json');
      expect(await HabitStorageService.instance.readCompletions(), isEmpty);
    });

    test('returns an empty map when the JSON root is not a map', () async {
      await store.write('completions', '[]');
      expect(await HabitStorageService.instance.readCompletions(), isEmpty);
    });

    test('skips a date key whose value is not a list', () async {
      await store.write(
        'completions',
        jsonEncode({'2026-06-22': 'not a list'}),
      );
      expect(await HabitStorageService.instance.readCompletions(), isEmpty);
    });
  });

  group('toggleCompletion', () {
    test('marks a habit done on the given date, returning true', () async {
      final done = await HabitStorageService.instance.toggleCompletion(
        'h1',
        '2026-06-22',
      );
      expect(done, isTrue);
      final completions = await HabitStorageService.instance.readCompletions();
      expect(completions['2026-06-22'], {'h1'});
    });

    test('toggling again un-marks it, returning false', () async {
      await HabitStorageService.instance.toggleCompletion('h1', '2026-06-22');
      final done = await HabitStorageService.instance.toggleCompletion(
        'h1',
        '2026-06-22',
      );
      expect(done, isFalse);
      final completions = await HabitStorageService.instance.readCompletions();
      expect(completions['2026-06-22'], isEmpty);
    });

    test('does not disturb another habit on the same date', () async {
      await HabitStorageService.instance.toggleCompletion('h1', '2026-06-22');
      await HabitStorageService.instance.toggleCompletion('h2', '2026-06-22');
      final completions = await HabitStorageService.instance.readCompletions();
      expect(completions['2026-06-22'], {'h1', 'h2'});
    });
  });

  group('completionsFor', () {
    test('returns every date a habit was completed on', () async {
      await HabitStorageService.instance.toggleCompletion('h1', '2026-06-20');
      await HabitStorageService.instance.toggleCompletion('h1', '2026-06-21');
      await HabitStorageService.instance.toggleCompletion('h2', '2026-06-21');
      final completions = await HabitStorageService.instance.completionsFor(
        'h1',
      );
      expect(completions.map((c) => c.date).toSet(), {
        '2026-06-20',
        '2026-06-21',
      });
    });

    test('returns empty for a habit with no completions', () async {
      expect(await HabitStorageService.instance.completionsFor('h1'), isEmpty);
    });
  });
}
