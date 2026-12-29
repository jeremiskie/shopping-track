import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import type { NoteItem, ShoppingNote } from '@/context/notes-context';

type EditableNoteCardProps = {
  note: ShoppingNote;
  onToggle: (id: number) => void;
  onRemove: (id: number) => void;
  onAddItem: (noteId: number, content: string, quantity?: string) => void;
  onUpdateItem: (noteId: number, itemId: number, content: string, quantity?: string) => void;
  onRemoveItem: (noteId: number, itemId: number) => void;
};

type QuantityStepperProps = {
  value: string;
  label: string;
  onChange: (value: string) => void;
};

function formatUpdatedAt(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 'Date unavailable' : date.toLocaleString();
}

function QuantityStepper({ value, label, onChange }: QuantityStepperProps) {
  const quantity = Number.parseInt(value, 10) || 1;
  return (
    <View style={styles.quantityControl}>
      <Text style={styles.quantityLabel}>Qty</Text>
      <View style={styles.stepper}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Decrease ${label} quantity`}
          onPress={() => onChange(String(Math.max(1, quantity - 1)))}
          style={styles.stepperButton}>
          <Text style={styles.stepperButtonText}>−</Text>
        </Pressable>
        <Text style={styles.quantityValue}>{value || '1'}</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Increase ${label} quantity`}
          onPress={() => onChange(String(quantity + 1))}
          style={styles.stepperButton}>
          <Text style={styles.stepperButtonText}>+</Text>
        </Pressable>
      </View>
    </View>
  );
}

export default function EditableNoteCard({
  note,
  onToggle,
  onRemove,
  onAddItem,
  onUpdateItem,
  onRemoveItem,
}: EditableNoteCardProps) {
  const [itemDraft, setItemDraft] = useState('');
  const [quantityVisible, setQuantityVisible] = useState(false);
  const [itemQuantity, setItemQuantity] = useState('1');
  const [editingItem, setEditingItem] = useState<NoteItem | null>(null);
  const [editingDraft, setEditingDraft] = useState('');
  const [editingQuantityVisible, setEditingQuantityVisible] = useState(false);
  const [editingQuantity, setEditingQuantity] = useState('1');
  const [validationError, setValidationError] = useState<string | null>(null);

  const addItem = () => {
    if (!itemDraft.trim()) {
      setValidationError('Enter a product to add it to this note.');
      return;
    }
    onAddItem(note.id, itemDraft, quantityVisible ? itemQuantity : '');
    setItemDraft('');
    setQuantityVisible(false);
    setItemQuantity('1');
    setValidationError(null);
  };

  const saveEdit = () => {
    if (!editingItem || !editingDraft.trim()) {
      setValidationError('A product note cannot be empty.');
      return;
    }
    onUpdateItem(
      note.id,
      editingItem.id,
      editingDraft,
      editingQuantityVisible ? editingQuantity : ''
    );
    setEditingItem(null);
    setEditingDraft('');
    setEditingQuantityVisible(false);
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

          <View style={styles.optionalQuantityRow}>
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                if (quantityVisible) {
                  setQuantityVisible(false);
                  setItemQuantity('1');
                } else {
                  setQuantityVisible(true);
                  setItemQuantity('1');
                }
              }}
              style={styles.sizeToggle}>
              <Text style={styles.sizeToggleText}>
                {quantityVisible ? '− Hide qty' : '+ Add qty (optional)'}
              </Text>
            </Pressable>
            {quantityVisible && (
              <QuantityStepper
                value={itemQuantity}
                label="new product"
                onChange={setItemQuantity}
              />
            )}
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
                      <View style={styles.optionalQuantityRow}>
                        <Pressable
                          accessibilityRole="button"
                          onPress={() => {
                            if (editingQuantityVisible) {
                              setEditingQuantityVisible(false);
                              setEditingQuantity('1');
                            } else {
                              setEditingQuantityVisible(true);
                              setEditingQuantity(item.quantity || '1');
                            }
                          }}
                          style={styles.sizeToggle}>
                          <Text style={styles.sizeToggleText}>
                            {editingQuantityVisible ? '− Hide qty' : '+ Add qty (optional)'}
                          </Text>
                        </Pressable>
                        {editingQuantityVisible && (
                          <QuantityStepper
                            value={editingQuantity}
                            label={item.content}
                            onChange={setEditingQuantity}
                          />
                        )}
                      </View>
                      <View style={styles.editActions}>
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
                            setEditingQuantityVisible(false);
                            setValidationError(null);
                          }}
                          style={styles.textActionButton}>
                          <Text style={styles.cancelAction}>Cancel</Text>
                        </Pressable>
                      </View>
                    </View>
                  ) : (
                    <>
                      <View style={styles.itemContentContainer}>
                        <Text style={styles.itemContent}>{item.content}</Text>
                        {item.quantity.length > 0 && (
                          <Text style={styles.itemQuantity}>Qty {item.quantity}</Text>
                        )}
                      </View>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`Edit ${item.content}`}
                        onPress={() => {
                          setEditingItem(item);
                          setEditingDraft(item.content);
                          setEditingQuantityVisible(Boolean(item.quantity));
                          setEditingQuantity(item.quantity || '1');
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

const styles = StyleSheet.create({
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
  optionalQuantityRow: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  sizeToggle: {
    alignSelf: 'flex-start',
    paddingVertical: 6,
  },
  sizeToggleText: {
    color: '#2E7D50',
    fontSize: 14,
    fontWeight: '600',
  },
  quantityControl: {
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderColor: '#CAD8D0',
    borderRadius: 10,
    borderWidth: 1,
    flexDirection: 'row',
    height: 48,
    justifyContent: 'space-between',
    paddingLeft: 10,
    paddingRight: 4,
  },
  quantityLabel: {
    color: '#668075',
    fontSize: 14,
  },
  stepper: {
    alignItems: 'center',
    flexDirection: 'row',
  },
  stepperButton: {
    alignItems: 'center',
    backgroundColor: '#E9F7EE',
    borderRadius: 8,
    height: 36,
    justifyContent: 'center',
    width: 36,
  },
  stepperButtonText: {
    color: '#2E7D50',
    fontSize: 20,
    fontWeight: '700',
  },
  quantityValue: {
    color: '#173B2A',
    fontSize: 16,
    fontWeight: '700',
    minWidth: 28,
    textAlign: 'center',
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
    fontSize: 15,
    paddingVertical: 8,
  },
  itemContentContainer: {
    flex: 1,
  },
  itemQuantity: {
    color: '#668075',
    fontSize: 12,
    marginBottom: 4,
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
    flex: 1,
    gap: 8,
  },
  editActions: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  editInput: {
    flex: 1,
    height: 44,
    minHeight: 40,
  },
});
