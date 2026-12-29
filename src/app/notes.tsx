import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useNotes } from '@/context/notes-context';

function formatUpdatedAt(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 'Date unavailable' : date.toLocaleString();
}

export default function NotesScreen() {
  const { notes, isReady, storageError } = useNotes();
  const [expandedNoteIds, setExpandedNoteIds] = useState<Set<number>>(() => new Set());

  const toggleNote = (id: number) => {
    setExpandedNoteIds((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>Notes</Text>
          <Text style={styles.subtitle}>Your saved products to buy</Text>
        </View>

        {!isReady ? (
          <Text style={storageError ? styles.storageError : styles.emptyText}>
            {storageError ?? 'Loading saved notes...'}
          </Text>
        ) : storageError ? (
          <Text style={styles.storageError}>{storageError}</Text>
        ) : notes.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyIcon}>📝</Text>
            <Text style={styles.emptyText}>No notes yet</Text>
            <Text style={styles.emptyHint}>Switch to Notes on Home to create a list.</Text>
          </View>
        ) : (
          <View style={styles.list}>
            {notes.map((note) => {
              const isExpanded = expandedNoteIds.has(note.id);

              return (
                <View key={note.id} style={styles.noteCard}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityState={{ expanded: isExpanded }}
                    onPress={() => toggleNote(note.id)}
                    style={({ pressed }) => [styles.noteHeader, pressed && styles.pressed]}>
                    <View style={styles.noteTitle}>
                      <Text style={styles.noteName}>Notes {note.id}</Text>
                      <Text style={styles.itemCount}>
                        {note.items.length} {note.items.length === 1 ? 'product' : 'products'}
                      </Text>
                    </View>
                    <Text style={styles.dateText}>{formatUpdatedAt(note.updatedAt)}</Text>
                    <Text style={styles.chevron}>{isExpanded ? '⌃' : '⌄'}</Text>
                  </Pressable>

                  {isExpanded && (
                    <View style={styles.details}>
                      {note.items.length === 0 ? (
                        <Text style={styles.noProducts}>No products in this note yet</Text>
                      ) : (
                        note.items.map((item) => (
                          <View key={item.id} style={styles.productRow}>
                            <Text style={styles.productName}>{item.content}</Text>
                            {item.quantity.length > 0 && (
                              <Text style={styles.productQuantity}>Qty {item.quantity}</Text>
                            )}
                          </View>
                        ))
                      )}
                    </View>
                  )}
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F7FAF8',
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
  emptyState: {
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderColor: '#DCE9E1',
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 48,
  },
  emptyIcon: {
    fontSize: 42,
  },
  emptyText: {
    color: '#668075',
    fontSize: 16,
    marginTop: 12,
    textAlign: 'center',
  },
  emptyHint: {
    color: '#668075',
    fontSize: 13,
    marginTop: 6,
    textAlign: 'center',
  },
  storageError: {
    color: '#B42318',
    fontSize: 14,
    textAlign: 'center',
  },
  list: {
    gap: 12,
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
    minHeight: 76,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  pressed: {
    opacity: 0.75,
  },
  noteTitle: {
    flex: 1,
  },
  noteName: {
    color: '#173B2A',
    fontSize: 18,
    fontWeight: '700',
  },
  itemCount: {
    color: '#668075',
    fontSize: 12,
    marginTop: 4,
  },
  dateText: {
    color: '#668075',
    flexShrink: 1,
    fontSize: 11,
    marginLeft: 10,
    textAlign: 'right',
  },
  chevron: {
    color: '#668075',
    fontSize: 20,
    marginLeft: 10,
  },
  details: {
    borderTopColor: '#EDF2EF',
    borderTopWidth: 1,
    paddingHorizontal: 16,
  },
  noProducts: {
    color: '#668075',
    fontSize: 14,
    paddingVertical: 16,
  },
  productRow: {
    alignItems: 'center',
    borderBottomColor: '#EDF2EF',
    borderBottomWidth: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
    paddingVertical: 13,
  },
  productName: {
    color: '#173B2A',
    flex: 1,
    fontSize: 15,
    fontWeight: '600',
  },
  productQuantity: {
    color: '#668075',
    fontSize: 13,
  },
});
