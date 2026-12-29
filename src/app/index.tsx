import { useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
  PanResponder,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import EditableNoteCard from '@/components/editable-note-card';
import { useBaskets, type Basket } from '@/context/basket-context';
import { useNotes } from '@/context/notes-context';

type BasketCardProps = {
  basket: Basket;
  name: string;
  index: number;
  basketCount: number;
  onToggle: (id: number) => void;
  onRemove: (id: number) => void;
  onMove: (id: number, targetIndex: number) => void;
  onUpdate: (
    id: number,
    field: 'product' | 'price' | 'quantity' | 'size' | 'unit' | 'sizeCategory',
    value: string
  ) => void;
  onAddItem: (id: number) => void;
  onRemoveItem: (basketId: number, itemId: number) => void;
};

function BasketCard({
  basket,
  name,
  index,
  basketCount,
  onToggle,
  onRemove,
  onMove,
  onUpdate,
  onAddItem,
  onRemoveItem,
}: BasketCardProps) {
  const [sizeVisible, setSizeVisible] = useState(Boolean(basket.size));
  const panResponder = useMemo(
    () =>
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onStartShouldSetPanResponderCapture: () => true,
      onMoveShouldSetPanResponder: (_, gesture) => Math.abs(gesture.dy) > 4,
      onMoveShouldSetPanResponderCapture: (_, gesture) => Math.abs(gesture.dy) > 4,
      onPanResponderTerminationRequest: () => false,
      onPanResponderRelease: (_, gesture) => {
        if (Math.abs(gesture.dy) < 35) return;
        const targetIndex = Math.max(
          0,
          Math.min(basketCount - 1, index + Math.round(gesture.dy / 70))
        );
        if (targetIndex !== index) onMove(basket.id, targetIndex);
      },
    }),
    [basket.id, basketCount, index, onMove]
  );

  return (
    <View style={styles.basketCard}>
      <View style={styles.basketHeader}>
        <Pressable
          accessibilityRole="button"
          onPress={() => onToggle(basket.id)}
          style={styles.basketTitleButton}>
          <Text style={styles.basketName}>{name}</Text>
          <Text style={styles.expandText}>{basket.expanded ? 'Hide' : 'Open'}</Text>
        </Pressable>

        <View {...panResponder.panHandlers} style={styles.dragHandle}>
          <Text style={styles.dragHandleText}>≡</Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Remove ${name}`}
          onPress={() => onRemove(basket.id)}
          style={styles.removeButton}>
          <Text style={styles.removeButtonText}>×</Text>
        </Pressable>
      </View>

      {basket.expanded && (
        <View style={styles.basketDetails}>
          <TextInput
            value={basket.product}
            onChangeText={(value) => onUpdate(basket.id, 'product', value)}
            placeholder="Product item"
            placeholderTextColor="#75877E"
            selectionColor="#2E7D50"
            style={styles.input}
          />
          <View style={styles.fieldRow}>
            <TextInput
              value={basket.price}
              onChangeText={(value) => onUpdate(basket.id, 'price', value)}
              placeholder="Price"
              placeholderTextColor="#75877E"
              selectionColor="#2E7D50"
              keyboardType="decimal-pad"
              style={[styles.input, styles.halfInput]}
            />
            <View style={styles.quantityControl}>
              <Text style={styles.quantityLabel}>Qty</Text>
              <View style={styles.stepper}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Decrease quantity for ${name}`}
                  onPress={() => {
                    const quantity = Number.parseInt(basket.quantity, 10) || 1;
                    onUpdate(basket.id, 'quantity', String(Math.max(1, quantity - 1)));
                  }}
                  style={styles.stepperButton}>
                  <Text style={styles.stepperButtonText}>−</Text>
                </Pressable>
                <Text style={styles.quantityValue}>{basket.quantity || '1'}</Text>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Increase quantity for ${name}`}
                  onPress={() => {
                    const quantity = Number.parseInt(basket.quantity, 10) || 1;
                    onUpdate(basket.id, 'quantity', String(quantity + 1));
                  }}
                  style={styles.stepperButton}>
                  <Text style={styles.stepperButtonText}>+</Text>
                </Pressable>
              </View>
            </View>
          </View>
          <View>
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                if (sizeVisible) onUpdate(basket.id, 'size', '');
                setSizeVisible(!sizeVisible);
              }}
              style={styles.sizeToggle}>
              <Text style={styles.sizeToggleText}>
                {sizeVisible ? '− Hide size' : '+ Add size (optional)'}
              </Text>
            </Pressable>
            {sizeVisible && (
              <View style={styles.optionalSizeContainer}>
                {basket.unit === 'other' && (
                  <View style={styles.categoryChoices}>
                    {(['food', 'clothing'] as const).map((category) => (
                      <Pressable
                        key={category}
                        onPress={() => {
                          onUpdate(basket.id, 'sizeCategory', category);
                          onUpdate(basket.id, 'size', '');
                          if (category === 'food') onUpdate(basket.id, 'unit', 'ml');
                        }}
                        style={[
                          styles.categoryButton,
                          basket.sizeCategory === category && styles.unitButtonSelected,
                        ]}>
                        <Text
                          style={[
                            styles.unitButtonText,
                            basket.sizeCategory === category && styles.unitButtonTextSelected,
                          ]}>
                          {category === 'food' ? 'Food' : 'Clothing'}
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                )}

                {basket.sizeCategory === 'clothing' ? (
                  <View style={styles.clothingSizes}>
                    {['XS', 'S', 'M', 'L', 'XL', 'XXL'].map((size) => (
                      <Pressable
                        key={size}
                        accessibilityRole="button"
                        accessibilityState={{ selected: basket.size === size }}
                        onPress={() => onUpdate(basket.id, 'size', size)}
                        style={[
                          styles.unitButton,
                          basket.size === size && styles.unitButtonSelected,
                        ]}>
                        <Text
                          style={[
                            styles.unitButtonText,
                            basket.size === size && styles.unitButtonTextSelected,
                          ]}>
                          {size}
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                ) : (
                  <>
                    <TextInput
                      value={basket.size}
                      onChangeText={(value) => onUpdate(basket.id, 'size', value)}
                      placeholder="Size"
                      placeholderTextColor="#75877E"
                      selectionColor="#2E7D50"
                      keyboardType="decimal-pad"
                      style={[styles.input, styles.sizeInput]}
                    />
                    <View style={styles.unitChoices}>
                      {['ml', 'pcs', 'kg', 'L', 'other'].map((unit) => (
                    <Pressable
                      key={unit}
                      onPress={() => {
                        onUpdate(basket.id, 'unit', unit);
                        if (unit !== 'other' && basket.sizeCategory !== 'food') {
                          onUpdate(basket.id, 'sizeCategory', 'food');
                          onUpdate(basket.id, 'size', '');
                        }
                      }}
                      style={[
                        styles.unitButton,
                        basket.unit === unit && styles.unitButtonSelected,
                      ]}>
                      <Text
                        style={[
                          styles.unitButtonText,
                          basket.unit === unit && styles.unitButtonTextSelected,
                        ]}>
                        {unit}
                      </Text>
                    </Pressable>
                      ))}
                    </View>
                  </>
                )}
              </View>
            )}
          </View>
          <Pressable
            accessibilityRole="button"
            onPress={() => onAddItem(basket.id)}
            style={styles.addItemButton}>
            <Text style={styles.addItemButtonText}>Add item</Text>
          </Pressable>

          {basket.items.map((item) => (
            <View key={item.id} style={styles.itemRow}>
              <View style={styles.itemTextContainer}>
                <Text style={styles.itemName}>{item.product}</Text>
                <Text style={styles.itemMeta}>
                  {item.quantity || '1'} ×
                  {item.size
                    ? item.sizeCategory === 'clothing'
                      ? ` Size ${item.size}`
                      : ` ${item.size} ${item.unit}`
                    : ''}
                  {item.price ? ` · ₱${item.price}` : ''}
                </Text>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Remove ${item.product}`}
                onPress={() => onRemoveItem(basket.id, item.id)}
                style={styles.itemRemoveButton}>
                <Text style={styles.itemRemoveText}>×</Text>
              </Pressable>
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

export default function HomeScreen() {
  const {
    baskets,
    addBasket,
    toggleBasket,
    removeBasket,
    moveBasket,
    updateBasket,
    addItem,
    removeItem,
    isReady: basketsReady,
    storageError: basketStorageError,
  } = useBaskets();
  const {
    notes,
    addNote,
    toggleNote,
    removeNote,
    addNoteItem,
    updateNoteItem,
    removeNoteItem,
    isReady: notesReady,
    storageError: notesStorageError,
  } = useNotes();
  const [mode, setMode] = useState<'basket' | 'notes'>('basket');
  const isBasketMode = mode === 'basket';
  const isReady = isBasketMode ? basketsReady : notesReady;
  const storageError = isBasketMode ? basketStorageError : notesStorageError;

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
            <Text style={styles.appName}>Shopping Track</Text>
            <Text style={styles.subtitle}>Your shopping, organized.</Text>
          </View>

          <View style={styles.mainContent}>
            {!isReady && (
              <Text style={styles.storageStatus}>
                {storageError ?? 'Loading saved baskets...'}
              </Text>
            )}
            {isReady && storageError && (
              <Text style={styles.storageError}>{storageError}</Text>
            )}
            <View style={styles.modeSwitchRow}>
              <Text style={styles.modeLabel}>
                Adding to {isBasketMode ? 'Basket' : 'Notes'}
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Switch to ${isBasketMode ? 'Notes' : 'Basket'}`}
                onPress={() => setMode(isBasketMode ? 'notes' : 'basket')}
                style={({ pressed }) => [styles.modeSwitchButton, pressed && styles.addButtonPressed]}>
                <Text style={styles.modeSwitchText}>
                  Switch to {isBasketMode ? 'Notes' : 'Basket'}
                </Text>
              </Pressable>
            </View>
            <Pressable
              accessibilityRole="button"
              disabled={!isReady}
              onPress={isBasketMode ? addBasket : addNote}
              style={({ pressed }) => [
                styles.addButton,
                pressed && styles.addButtonPressed,
                !isReady && styles.disabledButton,
              ]}>
              <Text style={styles.addButtonText}>{isBasketMode ? 'Basket' : 'Notes'}</Text>
            </Pressable>

            {isBasketMode && baskets.length > 0 && (
              <View style={styles.basketList}>
                {baskets.map((basket, index) => (
                  <BasketCard
                    key={basket.id}
                    basket={basket}
                    name={`Basket ${basket.id}`}
                    index={index}
                    basketCount={baskets.length}
                    onToggle={toggleBasket}
                    onRemove={removeBasket}
                    onMove={moveBasket}
                    onUpdate={updateBasket}
                    onAddItem={addItem}
                    onRemoveItem={removeItem}
                  />
                ))}
              </View>
            )}
            {!isBasketMode && notes.length > 0 && (
              <View style={styles.basketList}>
                {notes.map((note) => (
                  <EditableNoteCard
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
          </View>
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
    alignItems: 'center',
  },
  appName: {
    color: '#173B2A',
    fontSize: 34,
    fontWeight: '800',
  },
  subtitle: {
    color: '#668075',
    fontSize: 16,
    marginTop: 8,
  },
  mainContent: {
    alignItems: 'center',
    marginTop: 56,
  },
  storageStatus: {
    color: '#668075',
    fontSize: 14,
    marginBottom: 16,
  },
  storageError: {
    color: '#B42318',
    fontSize: 14,
    marginBottom: 16,
    textAlign: 'center',
  },
  modeSwitchRow: {
    alignItems: 'center',
    alignSelf: 'stretch',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  modeLabel: {
    color: '#668075',
    fontSize: 14,
    fontWeight: '600',
  },
  modeSwitchButton: {
    borderColor: '#CAD8D0',
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  modeSwitchText: {
    color: '#2E7D50',
    fontSize: 13,
    fontWeight: '700',
  },
  addButton: {
    backgroundColor: '#2E7D50',
    borderRadius: 16,
    paddingHorizontal: 36,
    paddingVertical: 16,
  },
  addButtonPressed: {
    opacity: 0.75,
    transform: [{ scale: 0.98 }],
  },
  disabledButton: {
    opacity: 0.6,
  },
  addButtonText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '700',
  },
  basketList: {
    alignSelf: 'stretch',
    gap: 12,
    marginTop: 28,
  },
  basketCard: {
    backgroundColor: '#FFFFFF',
    borderColor: '#DCE9E1',
    borderRadius: 14,
    borderWidth: 1,
    overflow: 'hidden',
  },
  basketHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    minHeight: 58,
  },
  basketTitleButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
  },
  basketName: {
    color: '#173B2A',
    fontSize: 18,
    fontWeight: '700',
  },
  expandText: {
    color: '#668075',
    fontSize: 13,
  },
  dragHandle: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 58,
    width: 44,
  },
  dragHandleText: {
    color: '#668075',
    fontSize: 25,
  },
  removeButton: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 58,
    width: 44,
  },
  removeButtonText: {
    color: '#B42318',
    fontSize: 25,
  },
  basketDetails: {
    borderTopColor: '#EDF2EF',
    borderTopWidth: 1,
    gap: 10,
    padding: 14,
  },
  fieldRow: {
    flexDirection: 'row',
    gap: 10,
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
  halfInput: {
    flex: 1,
  },
  quantityControl: {
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderColor: '#CAD8D0',
    borderRadius: 10,
    borderWidth: 1,
    flex: 1,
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
  sizeToggle: {
    alignSelf: 'flex-start',
    paddingVertical: 6,
  },
  sizeToggleText: {
    color: '#2E7D50',
    fontSize: 14,
    fontWeight: '600',
  },
  optionalSizeContainer: {
    gap: 8,
    paddingBottom: 4,
  },
  categoryChoices: {
    flexDirection: 'row',
    gap: 8,
  },
  categoryButton: {
    borderColor: '#CAD8D0',
    borderRadius: 8,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  clothingSizes: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  sizeInput: {
    width: 92,
  },
  unitChoices: {
    flex: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  unitButton: {
    borderColor: '#CAD8D0',
    borderRadius: 8,
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 8,
  },
  unitButtonSelected: {
    backgroundColor: '#2E7D50',
    borderColor: '#2E7D50',
  },
  unitButtonText: {
    color: '#173B2A',
    fontSize: 12,
  },
  unitButtonTextSelected: {
    color: '#FFFFFF',
  },
  addItemButton: {
    alignItems: 'center',
    backgroundColor: '#E9F7EE',
    borderRadius: 10,
    paddingVertical: 12,
  },
  addItemButtonText: {
    color: '#2E7D50',
    fontWeight: '700',
  },
  itemRow: {
    alignItems: 'center',
    backgroundColor: '#F7FAF8',
    borderRadius: 8,
    flexDirection: 'row',
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  itemTextContainer: {
    flex: 1,
  },
  itemName: {
    color: '#173B2A',
    fontWeight: '700',
  },
  itemMeta: {
    color: '#668075',
    fontSize: 12,
    marginTop: 3,
  },
  itemRemoveButton: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 36,
    width: 36,
  },
  itemRemoveText: {
    color: '#B42318',
    fontSize: 24,
  },
});
