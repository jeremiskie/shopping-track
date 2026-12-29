import { useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';

import { useBaskets, type Basket } from '@/context/basket-context';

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

function formatDateTime(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 'Date & time unavailable' : date.toLocaleString();
}

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) => {
    const entities: Record<string, string> = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    };
    return entities[character];
  });
}

function createReceiptHtml(basket: Basket) {
  const dateTime = formatDateTime(basket.createdAt);
  const total = basket.items.reduce(
    (sum, item) => sum + getUnitPrice(item.price) * getQuantity(item.quantity),
    0
  );
  const rows = basket.items
    .map((item) => {
      const quantity = getQuantity(item.quantity);
      const unitPrice = getUnitPrice(item.price);
      const size = item.size
        ? item.sizeCategory === 'clothing'
          ? `Size ${item.size}`
          : `${item.size} ${item.unit}`
        : '—';

      return `
        <tr>
          <td>${escapeHtml(item.product)}</td>
          <td>${quantity}</td>
          <td>${escapeHtml(size)}</td>
          <td>${item.price ? formatPeso(unitPrice) : '—'}</td>
          <td>${item.price ? formatPeso(unitPrice * quantity) : '—'}</td>
        </tr>`;
    })
    .join('');

  return `<!doctype html>
    <html>
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <style>
          body { color: #173B2A; font: 14px Arial, sans-serif; margin: 32px; }
          h1 { font-size: 24px; margin: 0 0 6px; }
          .muted { color: #668075; margin: 0 0 24px; }
          table { border-collapse: collapse; width: 100%; }
          th, td { border-bottom: 1px solid #DCE9E1; padding: 10px 6px; text-align: left; }
          th { color: #668075; font-size: 12px; }
          .amount { text-align: right; white-space: nowrap; }
          .total { border-top: 2px solid #173B2A; font-size: 18px; font-weight: bold; margin-top: 18px; padding-top: 14px; text-align: right; }
        </style>
      </head>
      <body>
        <h1>Shopping Track - Basket ${basket.id}</h1>
        <p class="muted">Date &amp; Time: ${escapeHtml(dateTime)}</p>
        <table>
          <thead>
            <tr><th>Product</th><th>Qty</th><th>Size</th><th>Each</th><th class="amount">Amount</th></tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>
        <p class="total">Total: ${formatPeso(total)}</p>
      </body>
    </html>`;
}

export default function MyBasketScreen() {
  const { baskets, isReady, storageError } = useBaskets();
  const [expandedBasketIds, setExpandedBasketIds] = useState<Set<number>>(() => new Set());
  const [printingBasketId, setPrintingBasketId] = useState<number | null>(null);
  const [receiptError, setReceiptError] = useState<{ basketId: number; message: string } | null>(
    null
  );

  const toggleBasket = (id: number) => {
    setExpandedBasketIds((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const printReceipt = async (basket: Basket) => {
    setPrintingBasketId(basket.id);
    setReceiptError(null);

    try {
      const html = createReceiptHtml(basket);
      if (Platform.OS === 'web') {
        const printWindow = window.open('', '_blank');
        if (!printWindow) {
          throw new Error('Allow pop-ups in your browser to print the receipt.');
        }
        printWindow.document.open();
        printWindow.document.write(html);
        printWindow.document.close();
        printWindow.focus();
        printWindow.print();
        return;
      }

      const { uri } = await Print.printToFileAsync({ html });
      await Sharing.shareAsync(uri, {
        dialogTitle: `Basket ${basket.id} receipt`,
        mimeType: 'application/pdf',
        UTI: '.pdf',
      });
    } catch (error) {
      setReceiptError({
        basketId: basket.id,
        message: error instanceof Error ? error.message : String(error),
      });
    } finally {
      setPrintingBasketId(null);
    }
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
                      <View style={styles.dateRow}>
                        <Text style={styles.dateLabel}>{'Date & Time'}</Text>
                        <Text style={styles.dateValue}>{formatDateTime(basket.createdAt)}</Text>
                      </View>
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
                      {basket.items.length > 0 && (
                        <Pressable
                          accessibilityRole="button"
                          disabled={printingBasketId !== null}
                          onPress={() => void printReceipt(basket)}
                          style={({ pressed }) => [
                            styles.printButton,
                            pressed && styles.pressed,
                            printingBasketId !== null && styles.disabledButton,
                          ]}>
                          <Text style={styles.printButtonText}>
                            {printingBasketId === basket.id
                              ? 'Preparing receipt...'
                              : 'Print this basket receipt'}
                          </Text>
                        </Pressable>
                      )}
                      {receiptError?.basketId === basket.id && (
                        <Text style={styles.receiptError}>{receiptError.message}</Text>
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
  dateRow: {
    borderBottomColor: '#EDF2EF',
    borderBottomWidth: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 12,
  },
  dateLabel: {
    color: '#668075',
    fontSize: 13,
  },
  dateValue: {
    color: '#173B2A',
    flexShrink: 1,
    fontSize: 13,
    marginLeft: 12,
    textAlign: 'right',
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
  printButton: {
    alignItems: 'center',
    backgroundColor: '#2E7D50',
    borderRadius: 10,
    marginBottom: 14,
    paddingVertical: 13,
  },
  disabledButton: {
    opacity: 0.6,
  },
  printButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  receiptError: {
    color: '#B42318',
    fontSize: 13,
    marginBottom: 12,
  },
});
