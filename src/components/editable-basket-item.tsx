import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import type { BasketItem, BasketItemUpdate, SizeCategory } from '@/context/basket-context';

type EditableBasketItemProps = {
  basketName: string;
  item: BasketItem;
  onUpdate: (updates: BasketItemUpdate) => void;
  onRemove: () => void;
};

const clothingSizes = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];
const units = ['ml', 'pcs', 'kg', 'L', 'other'];

export default function EditableBasketItem({
  basketName,
  item,
  onUpdate,
  onRemove,
}: EditableBasketItemProps) {
  const [editing, setEditing] = useState(false);
  const [product, setProduct] = useState(item.product);
  const [price, setPrice] = useState(item.price);
  const [quantity, setQuantity] = useState(item.quantity || '1');
  const [size, setSize] = useState(item.size);
  const [unit, setUnit] = useState(item.unit);
  const [sizeCategory, setSizeCategory] = useState<SizeCategory>(item.sizeCategory);
  const [sizeVisible, setSizeVisible] = useState(Boolean(item.size));
  const [validationError, setValidationError] = useState<string | null>(null);

  const beginEditing = () => {
    setProduct(item.product);
    setPrice(item.price);
    setQuantity(item.quantity || '1');
    setSize(item.size);
    setUnit(item.unit);
    setSizeCategory(item.sizeCategory);
    setSizeVisible(Boolean(item.size));
    setValidationError(null);
    setEditing(true);
  };

  const save = () => {
    if (!product.trim()) {
      setValidationError('Product name is required.');
      return;
    }

    onUpdate({
      product,
      price,
      quantity,
      size: sizeVisible ? size : '',
      unit,
      sizeCategory,
    });
    setEditing(false);
    setValidationError(null);
  };

  const changeQuantity = (delta: number) => {
    const currentQuantity = Number.parseInt(quantity, 10) || 1;
    setQuantity(String(Math.max(1, currentQuantity + delta)));
  };

  return (
    <View style={[styles.itemRow, editing && styles.editingRow]}>
      {editing ? (
        <View style={styles.editor}>
          <TextInput
            value={product}
            onChangeText={setProduct}
            placeholder="Product item"
            placeholderTextColor="#75877E"
            selectionColor="#2E7D50"
            style={styles.input}
          />
          <View style={styles.fieldRow}>
            <TextInput
              value={price}
              onChangeText={setPrice}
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
                  accessibilityLabel={`Decrease quantity for ${item.product}`}
                  onPress={() => changeQuantity(-1)}
                  style={styles.stepperButton}>
                  <Text style={styles.stepperButtonText}>−</Text>
                </Pressable>
                <Text style={styles.quantityValue}>{quantity}</Text>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Increase quantity for ${item.product}`}
                  onPress={() => changeQuantity(1)}
                  style={styles.stepperButton}>
                  <Text style={styles.stepperButtonText}>+</Text>
                </Pressable>
              </View>
            </View>
          </View>

          <Pressable
            accessibilityRole="button"
            onPress={() => {
              if (sizeVisible) {
                setSizeVisible(false);
                setSize('');
              } else {
                setSizeVisible(true);
              }
            }}
            style={styles.sizeToggle}>
            <Text style={styles.sizeToggleText}>
              {sizeVisible ? '− Hide size' : '+ Add size (optional)'}
            </Text>
          </Pressable>

          {sizeVisible && (
            <View style={styles.optionalSizeContainer}>
              {unit === 'other' && (
                <View style={styles.choicesRow}>
                  {(['food', 'clothing'] as const).map((category) => (
                    <Pressable
                      key={category}
                      accessibilityRole="button"
                      accessibilityState={{ selected: sizeCategory === category }}
                      onPress={() => {
                        setSizeCategory(category);
                        setSize('');
                        if (category === 'food') setUnit('ml');
                      }}
                      style={[
                        styles.choiceButton,
                        sizeCategory === category && styles.choiceButtonSelected,
                      ]}>
                      <Text
                        style={[
                          styles.choiceText,
                          sizeCategory === category && styles.choiceTextSelected,
                        ]}>
                        {category === 'food' ? 'Food' : 'Clothing'}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              )}

              {sizeCategory === 'clothing' ? (
                <View style={styles.choicesRow}>
                  {clothingSizes.map((clothingSize) => (
                    <Pressable
                      key={clothingSize}
                      accessibilityRole="button"
                      accessibilityState={{ selected: size === clothingSize }}
                      onPress={() => setSize(clothingSize)}
                      style={[
                        styles.choiceButton,
                        size === clothingSize && styles.choiceButtonSelected,
                      ]}>
                      <Text
                        style={[
                          styles.choiceText,
                          size === clothingSize && styles.choiceTextSelected,
                        ]}>
                        {clothingSize}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              ) : (
                <>
                  <TextInput
                    value={size}
                    onChangeText={setSize}
                    placeholder="Size"
                    placeholderTextColor="#75877E"
                    selectionColor="#2E7D50"
                    keyboardType="decimal-pad"
                    style={[styles.input, styles.sizeInput]}
                  />
                  <View style={styles.choicesRow}>
                    {units.map((unitOption) => (
                      <Pressable
                        key={unitOption}
                        accessibilityRole="button"
                        accessibilityState={{ selected: unit === unitOption }}
                        onPress={() => {
                          setUnit(unitOption);
                          if (unitOption !== 'other' && sizeCategory !== 'food') {
                            setSizeCategory('food');
                            setSize('');
                          }
                        }}
                        style={[
                          styles.choiceButton,
                          unit === unitOption && styles.choiceButtonSelected,
                        ]}>
                        <Text
                          style={[
                            styles.choiceText,
                            unit === unitOption && styles.choiceTextSelected,
                          ]}>
                          {unitOption}
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                </>
              )}
            </View>
          )}

          {validationError && <Text style={styles.validationError}>{validationError}</Text>}

          <View style={styles.actions}>
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                setEditing(false);
                setValidationError(null);
              }}
              style={styles.actionButton}>
              <Text style={styles.cancelText}>Cancel</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={save}
              style={[styles.actionButton, styles.saveButton]}>
              <Text style={styles.saveText}>Save</Text>
            </Pressable>
          </View>
        </View>
      ) : (
        <>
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
            accessibilityLabel={`Edit ${item.product}`}
            onPress={beginEditing}
            style={styles.itemActionButton}>
            <Text style={styles.editText}>Edit</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Remove ${item.product} from ${basketName}`}
            onPress={onRemove}
            style={styles.itemActionButton}>
            <Text style={styles.removeText}>×</Text>
          </Pressable>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  itemRow: {
    alignItems: 'center',
    backgroundColor: '#F7FAF8',
    borderRadius: 8,
    flexDirection: 'row',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  editingRow: {
    alignItems: 'stretch',
    flexDirection: 'column',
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
  itemActionButton: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 36,
    minWidth: 42,
    paddingHorizontal: 4,
  },
  editText: {
    color: '#2E7D50',
    fontSize: 13,
    fontWeight: '700',
  },
  removeText: {
    color: '#B42318',
    fontSize: 24,
  },
  editor: {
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
  fieldRow: {
    flexDirection: 'row',
    gap: 8,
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
    paddingLeft: 8,
    paddingRight: 4,
  },
  quantityLabel: {
    color: '#668075',
    fontSize: 13,
  },
  stepper: {
    alignItems: 'center',
    flexDirection: 'row',
  },
  stepperButton: {
    alignItems: 'center',
    backgroundColor: '#E9F7EE',
    borderRadius: 8,
    height: 34,
    justifyContent: 'center',
    width: 34,
  },
  stepperButtonText: {
    color: '#2E7D50',
    fontSize: 20,
    fontWeight: '700',
  },
  quantityValue: {
    color: '#173B2A',
    fontSize: 15,
    fontWeight: '700',
    minWidth: 24,
    textAlign: 'center',
  },
  sizeToggle: {
    alignSelf: 'flex-start',
    paddingVertical: 4,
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
  choicesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  choiceButton: {
    borderColor: '#CAD8D0',
    borderRadius: 8,
    borderWidth: 1,
    paddingHorizontal: 9,
    paddingVertical: 8,
  },
  choiceButtonSelected: {
    backgroundColor: '#2E7D50',
    borderColor: '#2E7D50',
  },
  choiceText: {
    color: '#173B2A',
    fontSize: 12,
  },
  choiceTextSelected: {
    color: '#FFFFFF',
  },
  sizeInput: {
    width: 92,
  },
  validationError: {
    color: '#B42318',
    fontSize: 12,
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
  },
  actionButton: {
    alignItems: 'center',
    borderColor: '#CAD8D0',
    borderRadius: 8,
    borderWidth: 1,
    justifyContent: 'center',
    minHeight: 38,
    minWidth: 76,
    paddingHorizontal: 12,
  },
  saveButton: {
    backgroundColor: '#2E7D50',
    borderColor: '#2E7D50',
  },
  cancelText: {
    color: '#668075',
    fontWeight: '600',
  },
  saveText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
});
