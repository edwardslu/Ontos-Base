import type { Flashcard, StudyDeck } from '../types/quizzedlet.ts';

/**
 * Counts how many flashcards are currently linked to each concept node ID.
 */
export function getConceptCardCounts(deck: StudyDeck): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const node of deck.concepts) {
    counts[node.id] = 0;
  }
  for (const card of deck.flashcards) {
    if (card.conceptId && counts[card.conceptId] !== undefined) {
      counts[card.conceptId] += 1;
    }
  }
  return counts;
}

/**
 * Returns flashcards whose conceptId does not match any concept node in the deck.
 */
export function getUnassignedFlashcards(deck: StudyDeck): Flashcard[] {
  const conceptIds = new Set(deck.concepts.map((c) => c.id));
  return deck.flashcards.filter((card) => !card.conceptId || !conceptIds.has(card.conceptId));
}

/**
 * Immutably reassigns a flashcard to another concept node within the same deck.
 * Returns the original deck reference unchanged if the target concept or card
 * does not exist, or if the card is already linked to that concept.
 */
export function reassignFlashcardConcept(
  deck: StudyDeck,
  cardId: string,
  targetConceptId: string
): StudyDeck {
  const targetExists = deck.concepts.some((c) => c.id === targetConceptId);
  if (!targetExists) return deck;

  const existingCard = deck.flashcards.find((c) => c.id === cardId);
  if (!existingCard || existingCard.conceptId === targetConceptId) {
    return deck;
  }

  return {
    ...deck,
    updatedAt: new Date().toISOString(),
    flashcards: deck.flashcards.map((card) =>
      card.id === cardId ? { ...card, conceptId: targetConceptId } : card
    ),
  };
}
