import type { Annotation, HistoryEntry } from '../../types/annotation.types';

export class HistoryManager {
  private undoStack: HistoryEntry[] = [];
  private redoStack: HistoryEntry[] = [];
  private maxStackSize: number = 100;

  private annotations: Annotation[] = [];

  constructor(initialAnnotations: Annotation[] = []) {
    this.annotations = [...initialAnnotations];
  }

  getAnnotations(): Annotation[] {
    return [...this.annotations];
  }

  canUndo(): boolean {
    return this.undoStack.length > 0;
  }

  canRedo(): boolean {
    return this.redoStack.length > 0;
  }

  pushAction(entry: Omit<HistoryEntry, 'snapshot'>): Annotation[] {
    const entryWithSnapshot: HistoryEntry = {
      ...entry,
      snapshot: [...this.annotations],
    };

    this.undoStack.push(entryWithSnapshot);
    if (this.undoStack.length > this.maxStackSize) {
      this.undoStack.shift();
    }
    this.redoStack = [];

    this.annotations = this.applyEntry(this.annotations, entry);
    return [...this.annotations];
  }

  undo(): Annotation[] | null {
    if (!this.canUndo()) return null;

    const entry = this.undoStack.pop()!;
    this.redoStack.push({
      ...entry,
      snapshot: [...this.annotations],
    });

    this.annotations = entry.snapshot;
    return [...this.annotations];
  }

  redo(): Annotation[] | null {
    if (!this.canRedo()) return null;

    const entry = this.redoStack.pop()!;
    this.undoStack.push({
      ...entry,
      snapshot: [...this.annotations],
    });

    this.annotations = this.applyEntry(entry.snapshot, entry);
    return [...this.annotations];
  }

  clearHistory(): void {
    this.undoStack = [];
    this.redoStack = [];
  }

  reset(annotations: Annotation[] = []): void {
    this.annotations = [...annotations];
    this.clearHistory();
  }

  private applyEntry(
    currentAnnotations: Annotation[],
    entry: Omit<HistoryEntry, 'snapshot'>
  ): Annotation[] {
    switch (entry.type) {
      case 'add':
        return [...currentAnnotations, ...entry.annotations];
      case 'delete': {
        const deleteIds = new Set(entry.annotations.map((a: Annotation) => a.id));
        return currentAnnotations.filter((a: Annotation) => !deleteIds.has(a.id));
      }
      case 'clear':
        return [];
      default:
        return currentAnnotations;
    }
  }
}
