import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useNotes, type NoteItem, type ShoppingNote } from '@/context/notes-context';

type NoteCardProps = {
  note: ShoppingNote;
  onToggle: (id: number) => void;
  onRemove: (id: number) => void;
  onAddItem: (noteId: number, content: string) => void;
  onUpdateItem: (noteId: number, itemId: number, content: string) => void;
  onRemoveItem: (noteId: number, itemId: number) => void;
};

function formatUpdatedAt(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 'Date unavailable' : date.toLocaleString();
}

function NoteCard({ note, onToggle, onRemove, onAddItem, onUpdateItem, onRemoveItem }: NoteCardProps) {
  const [itemDraft, setItemDraft] = useState('');
  const [editingItem, setEditingItem] = useState<NoteItem | null>(null);
  const [editingDraft, setEditingDraft] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);

  const addItem = () => {
    if (!itemDraft.trim()) {
      setValidationError('Enter a product to add it to this note.');
      return;
    }
    onAddItem(note.id, itemDraft);
    setItemDraft('');
    setValidationError(null);
  };

  const saveEdit = () => {
    if (!editingItem || !editingDraft.trim()) {
      setValidationError('A product note cannot be empty.');
      return;
    }
    onUpdateItem(note.id, editingItem.id, editingDraft);
    setEditingItem(null);
    setEditingDraft('');
    setValidationError(null);
  };

  return (
    <View style={styles.noteCard}>
      <View style={styles.noteHeader}>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded: note.expanded }}
          onPress={() => onToggle(note.id)}
          style={({ pressed }) => [styles.noteTitleButton, pressed && styles.pressed]}>
          <Text style={styles.noteName}>Notes {note.id}</Text>
          <Text style={styles.expandText}>{note.expanded ? 'Hide' : 'Open'}</Text>
        </Pressable>
        <Text style={styles.dateText}>{formatUpdatedAt(note.updatedAt)}</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Remove Notes ${note.id}`}
          onPress={() => onRemove(note.id)}
          style={styles.removeNoteButton}>
          <Text style={styles.removeNoteText}>×</Text>
        </Pressable>
      </View>

      {note.expanded && (
        <View style={styles.noteDetails}>
          <View style={styles.addRow}>
            <TextInput
              value={itemDraft}
              onChangeText={(value) => {
                setItemDraft(value);
                setValidationError(null);
              }}
              onSubmitEditing={addItem}
              placeholder="Product to buy"
              placeholderTextColor="#75877E"
              selectionColor="#2E7D50"
              returnKeyType="done"
              style={[styles.input, styles.productInput]}
            />
            <Pressable
              accessibilityRole="button"
              onPress={addItem}
              style={({ pressed }) => [styles.addItemButton, pressed && styles.pressed]}>
              <Text style={styles.addItemButtonText}>Add</Text>
            </Pressable>
          </View>

          {validationError && <Text style={styles.validationError}>{validationError}</Text>}

          {note.items.length === 0 ? (
            <Text style={styles.emptyItems}>No products in this note yet</Text>
          ) : (
            <View style={styles.itemList}>
              {note.items.map((item) => (
                <View key={item.id} style={styles.itemRow}>
                  {editingItem?.id === item.id ? (
                    <View style={styles.editContainer}>
                      <TextInput
                        autoFocus
                        value={editingDraft}
                        onChangeText={(value) => {
                          setEditingDraft(value);
                          setValidationError(null);
                        }}
                        onSubmitEditing={saveEdit}
                        placeholder="Product to buy"
                        placeholderTextColor="#75877E"
                        selectionColor="#2E7D50"
                        returnKeyType="done"
                        style={[styles.input, styles.editInput]}
                      />
                      <Pressable
                        accessibilityRole="button"
                        onPress={saveEdit}
                        style={styles.textActionButton}>
                        <Text style={styles.editAction}>Save</Text>
                      </Pressable>
                      <Pressable
                        accessibilityRole="button"
                        onPress={() => {
                          setEditingItem(null);
                          setEditingDraft('');
                          setValidationError(null);
                        }}
                        style={styles.textActionButton}>
                        <Text style={styles.cancelAction}>Cancel</Text>
                      </Pressable>
                    </View>
                  ) : (
                    <>
                      <Text style={styles.itemContent}>{item.content}</Text>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`Edit ${item.content}`}
                        onPress={() => {
                          setEditingItem(item);
                          setEditingDraft(item.content);
                          setValidationError(null);
                        }}
                        style={styles.textActionButton}>
                        <Text style={styles.editAction}>Edit</Text>
                      </Pressable>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`Remove ${item.content}`}
                        onPress={() => onRemoveItem(note.id, item.id)}
                        style={styles.textActionButton}>
                        <Text style={styles.removeItemText}>×</Text>
                      </Pressable>
                    </>
                  )}
                </View>
              ))}
            </View>
          )}
        </View>
      )}
    </View>
  );
}

export default function NotesScreen() {
  const {
    notes,
    isReady,
    storageError,
    addNote,
    toggleNote,
    removeNote,
    addNoteItem,
    updateNoteItem,
    removeNoteItem,
  } = useNotes();

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <KeyboardAvoidingView
        style={styles.keyboardView}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}>
        <ScrollView
          keyboardDismissMode="on-drag"
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.container}>
          <View style={styles.header}>
            <Text style={styles.title}>Notes</Text>
            <Text style={styles.subtitle}>Keep track of products you want to buy.</Text>
          </View>

          {!isReady && (
            <Text style={storageError ? styles.storageError : styles.statusText}>
              {storageError ?? 'Loading saved notes...'}
            </Text>
          )}
          {isReady && storageError && <Text style={styles.storageError}>{storageError}</Text>}

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Add Notes"
            disabled={!isReady}
            onPress={addNote}
            style={({ pressed }) => [
              styles.addNoteButton,
              pressed && styles.pressed,
              !isReady && styles.disabledButton,
            ]}>
            <Text style={styles.addNoteButtonText}>Notes</Text>
          </Pressable>

          {notes.length > 0 && (
            <View style={styles.noteList}>
              {notes.map((note) => (
                <NoteCard
                  key={note.id}
                  note={note}
                  onToggle={toggleNote}
                  onRemove={removeNote}
                  onAddItem={addNoteItem}
                  onUpdateItem={updateNoteItem}
                  onRemoveItem={removeNoteItem}
                />
              ))}
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F7FAF8',
  },
  keyboardView: {
    flex: 1,
  },
  container: {
    minHeight: '100%',
    paddingHorizontal: 24,
    paddingTop: 32,
    paddingBottom: 48,
  },
  header: {
    marginBottom: 28,
  },
  title: {
    color: '#173B2A',
    fontSize: 34,
    fontWeight: '800',
  },
  subtitle: {
    color: '#668075',
    fontSize: 16,
    marginTop: 6,
  },
  statusText: {
    color: '#668075',
    fontSize: 14,
    marginBottom: 16,
    textAlign: 'center',
  },
  storageError: {
    color: '#B42318',
    fontSize: 14,
    marginBottom: 16,
    textAlign: 'center',
  },
  addNoteButton: {
    alignSelf: 'center',
    backgroundColor: '#2E7D50',
    borderRadius: 16,
    paddingHorizontal: 36,
    paddingVertical: 16,
  },
  addNoteButtonText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '700',
  },
  disabledButton: {
    opacity: 0.6,
  },
  noteList: {
    gap: 12,
    marginTop: 28,
  },
  noteCard: {
    backgroundColor: '#FFFFFF',
    borderColor: '#DCE9E1',
    borderRadius: 14,
    borderWidth: 1,
    overflow: 'hidden',
  },
  noteHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    minHeight: 58,
  },
  noteTitleButton: {
    alignItems: 'center',
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    minHeight: 58,
    paddingLeft: 18,
  },
  noteName: {
    color: '#173B2A',
    fontSize: 18,
    fontWeight: '700',
  },
  expandText: {
    color: '#668075',
    fontSize: 13,
    marginLeft: 10,
  },
  dateText: {
    color: '#668075',
    flexShrink: 1,
    fontSize: 11,
    marginLeft: 8,
    textAlign: 'right',
  },
  removeNoteButton: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 58,
    width: 44,
  },
  removeNoteText: {
    color: '#B42318',
    fontSize: 25,
  },
  pressed: {
    opacity: 0.75,
  },
  noteDetails: {
    borderTopColor: '#EDF2EF',
    borderTopWidth: 1,
    gap: 10,
    padding: 14,
  },
  addRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  input: {
    backgroundColor: '#FFFFFF',
    borderColor: '#CAD8D0',
    borderRadius: 10,
    borderWidth: 1,
    color: '#173B2A',
    fontSize: 16,
    height: 48,
    minHeight: 44,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  productInput: {
    flex: 1,
  },
  addItemButton: {
    alignItems: 'center',
    backgroundColor: '#E9F7EE',
    borderRadius: 10,
    justifyContent: 'center',
    minHeight: 48,
    minWidth: 64,
    paddingHorizontal: 14,
  },
  addItemButtonText: {
    color: '#2E7D50',
    fontWeight: '700',
  },
  validationError: {
    color: '#B42318',
    fontSize: 12,
  },
  emptyItems: {
    color: '#668075',
    fontSize: 14,
    paddingVertical: 8,
  },
  itemList: {
    gap: 8,
  },
  itemRow: {
    alignItems: 'center',
    backgroundColor: '#F7FAF8',
    borderRadius: 8,
    flexDirection: 'row',
    minHeight: 48,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  itemContent: {
    color: '#173B2A',
    flex: 1,
    fontSize: 15,
    paddingVertical: 8,
  },
  textActionButton: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 36,
    minWidth: 42,
    paddingHorizontal: 4,
  },
  editAction: {
    color: '#2E7D50',
    fontSize: 13,
    fontWeight: '700',
  },
  cancelAction: {
    color: '#668075',
    fontSize: 13,
    fontWeight: '600',
  },
  removeItemText: {
    color: '#B42318',
    fontSize: 22,
  },
  editContainer: {
    alignItems: 'center',
    flex: 1,
    flexDirection: 'row',
    gap: 4,
  },
  editInput: {
    flex: 1,
    height: 44,
    minHeight: 40,
  },
});
