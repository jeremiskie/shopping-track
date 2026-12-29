import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useBaskets } from '@/context/basket-context';

function getQuantity(value: string) {
  const quantity = Number.parseInt(value, 10);
  return Number.isFinite(quantity) && quantity > 0 ? quantity : 1;
}

function getUnitPrice(value: string) {
  const price = Number.parseFloat(value);
  return Number.isFinite(price) && price >= 0 ? price : 0;
}

function formatPeso(amount: number) {
  return `₱${amount.toFixed(2)}`;
}

export default function MyBasketScreen() {
  const { baskets, isReady, storageError } = useBaskets();
  const [expandedBasketIds, setExpandedBasketIds] = useState<Set<number>>(() => new Set());

  const toggleBasket = (id: number) => {
    setExpandedBasketIds((current) => {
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
          <Text style={styles.title}>My Basket</Text>
          <Text style={styles.subtitle}>Tap a basket to see its products</Text>
        </View>

        {!isReady ? (
          <Text style={storageError ? styles.storageError : styles.emptyText}>
            {storageError ?? 'Loading saved baskets...'}
          </Text>
        ) : storageError ? (
          <Text style={styles.storageError}>{storageError}</Text>
        ) : baskets.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyIcon}>🛒</Text>
            <Text style={styles.emptyText}>No baskets created yet</Text>
          </View>
        ) : (
          <View style={styles.list}>
            {baskets.map((basket) => {
              const isExpanded = expandedBasketIds.has(basket.id);
              const total = basket.items.reduce(
                (sum, item) => sum + getUnitPrice(item.price) * getQuantity(item.quantity),
                0
              );

              return (
                <View key={basket.id} style={styles.basketCard}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityState={{ expanded: isExpanded }}
                    onPress={() => toggleBasket(basket.id)}
                    style={({ pressed }) => [styles.basketHeader, pressed && styles.pressed]}>
                    <View style={styles.basketTitle}>
                      <Text style={styles.basketName}>Basket {basket.id}</Text>
                      <Text style={styles.itemCount}>
                        {basket.items.length} {basket.items.length === 1 ? 'product' : 'products'}
                      </Text>
                    </View>
                    <View style={styles.basketTotal}>
                      <Text style={styles.totalLabel}>Total</Text>
                      <Text style={styles.totalAmount}>{formatPeso(total)}</Text>
                    </View>
                    <Text style={styles.chevron}>{isExpanded ? '⌃' : '⌄'}</Text>
                  </Pressable>

                  {isExpanded && (
                    <View style={styles.details}>
                      {basket.items.length === 0 ? (
                        <Text style={styles.noProducts}>No products in this basket yet</Text>
                      ) : (
                        basket.items.map((item) => {
                          const quantity = getQuantity(item.quantity);
                          const unitPrice = getUnitPrice(item.price);
                          const lineTotal = unitPrice * quantity;

                          return (
                            <View key={item.id} style={styles.productRow}>
                              <View style={styles.productInfo}>
                                <Text style={styles.productName}>{item.product}</Text>
                                <Text style={styles.productMeta}>
                                  Qty {quantity}
                                  {item.size
                                    ? item.sizeCategory === 'clothing'
                                      ? ` · Size ${item.size}`
                                      : ` · ${item.size} ${item.unit}`
                                    : ''}
                                  {item.price ? ` · ${formatPeso(unitPrice)} each` : ''}
                                </Text>
                              </View>
                              <Text style={styles.productAmount}>
                                {item.price ? formatPeso(lineTotal) : '—'}
                              </Text>
                            </View>
                          );
                        })
                      )}

                      <View style={styles.totalRow}>
                        <Text style={styles.totalRowLabel}>Basket total</Text>
                        <Text style={styles.totalRowAmount}>{formatPeso(total)}</Text>
                      </View>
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
    paddingVertical: 48,
  },
  emptyIcon: {
    fontSize: 42,
  },
  emptyText: {
    color: '#668075',
    fontSize: 16,
    marginTop: 12,
  },
  storageError: {
    color: '#B42318',
    fontSize: 14,
    textAlign: 'center',
  },
  list: {
    gap: 12,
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
    minHeight: 76,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  pressed: {
    opacity: 0.75,
  },
  basketTitle: {
    flex: 1,
  },
  basketName: {
    color: '#173B2A',
    fontSize: 18,
    fontWeight: '700',
  },
  itemCount: {
    color: '#668075',
    fontSize: 12,
    marginTop: 4,
  },
  basketTotal: {
    alignItems: 'flex-end',
    marginLeft: 10,
  },
  totalLabel: {
    color: '#668075',
    fontSize: 12,
  },
  totalAmount: {
    color: '#2E7D50',
    fontSize: 17,
    fontWeight: '800',
    marginTop: 3,
  },
  chevron: {
    color: '#668075',
    fontSize: 20,
    marginLeft: 12,
  },
  details: {
    borderTopColor: '#EDF2EF',
    borderTopWidth: 1,
    paddingHorizontal: 16,
    paddingTop: 6,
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
    paddingVertical: 12,
  },
  productInfo: {
    flex: 1,
    paddingRight: 10,
  },
  productName: {
    color: '#173B2A',
    fontSize: 15,
    fontWeight: '700',
  },
  productMeta: {
    color: '#668075',
    fontSize: 12,
    marginTop: 4,
  },
  productAmount: {
    color: '#173B2A',
    fontSize: 15,
    fontWeight: '700',
  },
  totalRow: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 14,
  },
  totalRowLabel: {
    color: '#173B2A',
    fontSize: 14,
    fontWeight: '700',
  },
  totalRowAmount: {
    color: '#2E7D50',
    fontSize: 17,
    fontWeight: '800',
  },
});
