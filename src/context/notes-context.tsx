import { useSQLiteContext } from 'expo-sqlite';
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';

export type NoteItem = {
  id: number;
  content: string;
  quantity: string;
};

export type ShoppingNote = {
  id: number;
  updatedAt: string;
  expanded: boolean;
  items: NoteItem[];
};

type NotesState = {
  notes: ShoppingNote[];
};

type NoteRow = {
  id: number;
  sort_order: number;
  updated_at: string;
};

type NoteItemRow = {
  id: number;
  note_id: number;
  sort_order: number;
  content: string;
  quantity: string;
};

type NotesContextValue = {
  notes: ShoppingNote[];
  isReady: boolean;
  storageError: string | null;
  addNote: () => void;
  toggleNote: (id: number) => void;
  removeNote: (id: number) => void;
  addNoteItem: (noteId: number, content: string, quantity?: string) => void;
  updateNoteItem: (noteId: number, itemId: number, content: string, quantity?: string) => void;
  removeNoteItem: (noteId: number, itemId: number) => void;
};

const NotesContext = createContext<NotesContextValue | null>(null);
const EMPTY_STATE: NotesState = { notes: [] };

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : String(error);
}

export function NotesProvider({ children }: { children: ReactNode }) {
  const db = useSQLiteContext();
  const [state, setState] = useState<NotesState>(EMPTY_STATE);
  const [isReady, setIsReady] = useState(false);
  const [storageError, setStorageError] = useState<string | null>(null);
  const stateRef = useRef<NotesState>(EMPTY_STATE);
  const writeQueueRef = useRef<Promise<void>>(Promise.resolve());

  useEffect(() => {
    let active = true;

    const loadNotes = async () => {
      const noteRows = await db.getAllAsync<NoteRow>(
        'SELECT id, sort_order, updated_at FROM notes ORDER BY sort_order, id'
      );
      const itemRows = await db.getAllAsync<NoteItemRow>(
        'SELECT id, note_id, sort_order, content, quantity FROM note_items ORDER BY note_id, sort_order, id'
      );
      const itemsByNoteId = new Map<number, NoteItem[]>();

      itemRows.forEach((row) => {
        const items = itemsByNoteId.get(row.note_id) ?? [];
        items.push({ id: row.id, content: row.content, quantity: row.quantity });
        itemsByNoteId.set(row.note_id, items);
      });

      const loadedState: NotesState = {
        notes: noteRows.map((row) => ({
          id: row.id,
          updatedAt: row.updated_at,
          expanded: false,
          items: itemsByNoteId.get(row.id) ?? [],
        })),
      };

      if (active) {
        stateRef.current = loadedState;
        setState(loadedState);
        setStorageError(null);
        setIsReady(true);
      }
    };

    void loadNotes().catch((error: unknown) => {
      if (active) setStorageError(`Could not load saved notes: ${getErrorMessage(error)}`);
    });

    return () => {
      active = false;
    };
  }, [db]);

  const enqueueWrite = (operation: () => Promise<NotesState>) => {
    if (!isReady) return;

    const queuedWrite = writeQueueRef.current.then(async () => {
      const nextState = await operation();
      stateRef.current = nextState;
      setState(nextState);
      setStorageError(null);
    });

    writeQueueRef.current = queuedWrite.catch((error: unknown) => {
      setStorageError(`Could not save your notes: ${getErrorMessage(error)}`);
    });
  };

  const addNote = () => {
    enqueueWrite(async () => {
      const current = stateRef.current;
      const updatedAt = new Date().toISOString();
      if (current.notes.length === 0) {
        await db.runAsync("DELETE FROM sqlite_sequence WHERE name = 'notes'");
      }
      const result = await db.runAsync(
        'INSERT INTO notes (sort_order, updated_at) VALUES (?, ?)',
        current.notes.length,
        updatedAt
      );
      const note: ShoppingNote = {
        id: result.lastInsertRowId,
        updatedAt,
        expanded: false,
        items: [],
      };

      return { ...stateRef.current, notes: [...stateRef.current.notes, note] };
    });
  };

  const toggleNote = (id: number) => {
    if (!isReady) return;
    const nextState: NotesState = {
      ...stateRef.current,
      notes: stateRef.current.notes.map((note) =>
        note.id === id ? { ...note, expanded: !note.expanded } : note
      ),
    };
    stateRef.current = nextState;
    setState(nextState);
  };

  const removeNote = (id: number) => {
    enqueueWrite(async () => {
      const notes = stateRef.current.notes.filter((note) => note.id !== id);
      await db.withTransactionAsync(async () => {
        await db.runAsync('DELETE FROM notes WHERE id = ?', id);
        if (notes.length === 0) {
          await db.runAsync("DELETE FROM sqlite_sequence WHERE name = 'notes'");
        }
        for (let index = 0; index < notes.length; index += 1) {
          await db.runAsync('UPDATE notes SET sort_order = ? WHERE id = ?', index, notes[index].id);
        }
      });
      return { ...stateRef.current, notes };
    });
  };

  const addNoteItem = (noteId: number, content: string, quantity = '') => {
    const trimmedContent = content.trim();
    if (!trimmedContent) return;
    const trimmedQuantity = quantity.trim();

    enqueueWrite(async () => {
      const current = stateRef.current;
      const note = current.notes.find((item) => item.id === noteId);
      if (!note) return current;

      const updatedAt = new Date().toISOString();
      let itemId = 0;
      await db.withTransactionAsync(async () => {
        const result = await db.runAsync(
          'INSERT INTO note_items (note_id, sort_order, content, quantity) VALUES (?, ?, ?, ?)',
          noteId,
          note.items.length,
          trimmedContent,
          trimmedQuantity
        );
        itemId = result.lastInsertRowId;
        await db.runAsync('UPDATE notes SET updated_at = ? WHERE id = ?', updatedAt, noteId);
      });

      return {
        ...current,
        notes: current.notes.map((currentNote) =>
          currentNote.id === noteId
            ? {
                ...currentNote,
                updatedAt,
                items: [
                  ...currentNote.items,
                  { id: itemId, content: trimmedContent, quantity: trimmedQuantity },
                ],
              }
            : currentNote
        ),
      };
    });
  };

  const updateNoteItem = (noteId: number, itemId: number, content: string, quantity = '') => {
    const trimmedContent = content.trim();
    if (!trimmedContent) return;
    const trimmedQuantity = quantity.trim();

    enqueueWrite(async () => {
      const current = stateRef.current;
      const note = current.notes.find((item) => item.id === noteId);
      if (!note) return current;

      const updatedAt = new Date().toISOString();
      await db.withTransactionAsync(async () => {
        await db.runAsync(
          'UPDATE note_items SET content = ?, quantity = ? WHERE id = ? AND note_id = ?',
          trimmedContent,
          trimmedQuantity,
          itemId,
          noteId
        );
        await db.runAsync('UPDATE notes SET updated_at = ? WHERE id = ?', updatedAt, noteId);
      });

      return {
        ...current,
        notes: current.notes.map((currentNote) =>
          currentNote.id === noteId
            ? {
                ...currentNote,
                updatedAt,
                items: currentNote.items.map((item) =>
                  item.id === itemId
                    ? { ...item, content: trimmedContent, quantity: trimmedQuantity }
                    : item
                ),
              }
            : currentNote
        ),
      };
    });
  };

  const removeNoteItem = (noteId: number, itemId: number) => {
    enqueueWrite(async () => {
      const current = stateRef.current;
      const note = current.notes.find((item) => item.id === noteId);
      if (!note) return current;
      const items = note.items.filter((item) => item.id !== itemId);
      const updatedAt = new Date().toISOString();

      await db.withTransactionAsync(async () => {
        await db.runAsync('DELETE FROM note_items WHERE id = ? AND note_id = ?', itemId, noteId);
        for (let index = 0; index < items.length; index += 1) {
          await db.runAsync(
            'UPDATE note_items SET sort_order = ? WHERE id = ? AND note_id = ?',
            index,
            items[index].id,
            noteId
          );
        }
        await db.runAsync('UPDATE notes SET updated_at = ? WHERE id = ?', updatedAt, noteId);
      });

      return {
        ...current,
        notes: current.notes.map((currentNote) =>
          currentNote.id === noteId ? { ...currentNote, items, updatedAt } : currentNote
        ),
      };
    });
  };

  return (
    <NotesContext.Provider
      value={{
        notes: state.notes,
        isReady,
        storageError,
        addNote,
        toggleNote,
        removeNote,
        addNoteItem,
        updateNoteItem,
        removeNoteItem,
      }}>
      {children}
    </NotesContext.Provider>
  );
}

export function useNotes() {
  const context = useContext(NotesContext);
  if (!context) throw new Error('useNotes must be used within NotesProvider');
  return context;
}
