import test from 'node:test';
import assert from 'node:assert/strict';
import type { StudyDeck } from '../types/quizzedlet';
import {
  getConceptCardCounts,
  getUnassignedFlashcards,
  reassignFlashcardConcept,
} from './conceptGraph';

const sampleDeck: StudyDeck = {
  id: 'deck-1',
  title: 'Raft Consensus',
  subject: 'Distributed Systems',
  updatedAt: '2026-12-01T00:00:00.000Z',
  sourceSummary: 'Test summary',
  generatedBy: 'Ontos',
  concepts: [
    { id: 'c1', label: 'Leader Election', summary: 'Randomized timeouts', tier: 0, x: 100, y: 100 },
    { id: 'c2', label: 'Log Matching', summary: 'Index & term invariants', tier: 1, x: 300, y: 100 },
    { id: 'c3', label: 'Safety', summary: 'Commit rules', tier: 2, x: 200, y: 240 },
  ],
  edges: [{ from: 'c1', to: 'c2', relation: 'enables' }],
  flashcards: [
    { id: 'fc1', front: 'Q1', back: 'A1', conceptId: 'c1', easeFactor: 2.5, intervalDays: 1, repetitions: 0 },
    { id: 'fc2', front: 'Q2', back: 'A2', conceptId: 'c1', easeFactor: 2.5, intervalDays: 1, repetitions: 0 },
    { id: 'fc3', front: 'Q3', back: 'A3', conceptId: 'c2', easeFactor: 2.5, intervalDays: 1, repetitions: 0 },
    { id: 'fc4', front: 'Q4', back: 'A4', conceptId: 'missing-id', easeFactor: 2.5, intervalDays: 1, repetitions: 0 },
  ],
  quiz: [],
};

test('getConceptCardCounts counts cards per concept node and ignores unknown conceptIds', () => {
  const counts = getConceptCardCounts(sampleDeck);
  assert.deepEqual(counts, { c1: 2, c2: 1, c3: 0 });
});

test('getUnassignedFlashcards identifies cards not linked to any existing concept node', () => {
  const unassigned = getUnassignedFlashcards(sampleDeck);
  assert.deepEqual(
    unassigned.map((c) => c.id),
    ['fc4']
  );
});

test('reassignFlashcardConcept moves a card to another concept and updates counts', () => {
  const updated = reassignFlashcardConcept(sampleDeck, 'fc1', 'c3');
  assert.notEqual(updated, sampleDeck);
  assert.equal(updated.flashcards.find((c) => c.id === 'fc1')?.conceptId, 'c3');
  assert.deepEqual(getConceptCardCounts(updated), { c1: 1, c2: 1, c3: 1 });

  // Reassigning an unassigned card links it cleanly
  const assigned = reassignFlashcardConcept(updated, 'fc4', 'c2');
  assert.equal(getUnassignedFlashcards(assigned).length, 0);
  assert.deepEqual(getConceptCardCounts(assigned), { c1: 1, c2: 2, c3: 1 });
});

test('reassignFlashcardConcept returns original deck for no-op or invalid targets', () => {
  assert.equal(reassignFlashcardConcept(sampleDeck, 'fc1', 'c1'), sampleDeck);
  assert.equal(reassignFlashcardConcept(sampleDeck, 'fc1', 'non-existent'), sampleDeck);
  assert.equal(reassignFlashcardConcept(sampleDeck, 'unknown-card', 'c2'), sampleDeck);
});
