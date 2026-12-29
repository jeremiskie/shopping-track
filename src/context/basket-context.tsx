import { useSQLiteContext } from 'expo-sqlite';
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';

export type SizeCategory = 'food' | 'clothing';

export type BasketItem = {
  id: number;
  product: string;
  price: string;
  quantity: string;
  size: string;
  unit: string;
  sizeCategory: SizeCategory;
};

export type BasketItemUpdate = Pick<
  BasketItem,
  'product' | 'price' | 'quantity' | 'size' | 'unit' | 'sizeCategory'
>;

export type Basket = {
  id: number;
  expanded: boolean;
  product: string;
  price: string;
  quantity: string;
  size: string;
  unit: string;
  sizeCategory: SizeCategory;
  createdAt: string;
  items: BasketItem[];
};

type BasketState = {
  baskets: Basket[];
};

type BasketRow = {
  id: number;
  sort_order: number;
  product: string;
  price: string;
  quantity: string;
  size: string;
  unit: string;
  size_category: string;
  created_at: string;
};

type BasketItemRow = BasketRow & {
  basket_id: number;
};

type BasketContextValue = {
  baskets: Basket[];
  isReady: boolean;
  storageError: string | null;
  addBasket: () => void;
  toggleBasket: (id: number) => void;
  removeBasket: (id: number) => void;
  moveBasket: (id: number, targetIndex: number) => void;
  updateBasket: (
    id: number,
    field: 'product' | 'price' | 'quantity' | 'size' | 'unit' | 'sizeCategory',
    value: string
  ) => void;
  addItem: (id: number) => void;
  updateItem: (basketId: number, itemId: number, updates: BasketItemUpdate) => void;
  removeItem: (basketId: number, itemId: number) => void;
};

const BasketContext = createContext<BasketContextValue | null>(null);
const EMPTY_STATE: BasketState = { baskets: [] };

function toSizeCategory(value: string): SizeCategory {
  return value === 'clothing' ? 'clothing' : 'food';
}

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : String(error);
}

export function BasketProvider({ children }: { children: ReactNode }) {
  const db = useSQLiteContext();
  const [state, setState] = useState<BasketState>(EMPTY_STATE);
  const [isReady, setIsReady] = useState(false);
  const [storageError, setStorageError] = useState<string | null>(null);
  const stateRef = useRef<BasketState>(EMPTY_STATE);
  const writeQueueRef = useRef<Promise<void>>(Promise.resolve());

  useEffect(() => {
    let active = true;

    const loadBaskets = async () => {
      const basketRows = await db.getAllAsync<BasketRow>(
        'SELECT id, sort_order, product, price, quantity, size, unit, size_category, created_at FROM baskets ORDER BY sort_order, id'
      );
      const itemRows = await db.getAllAsync<BasketItemRow>(
        'SELECT id, basket_id, sort_order, product, price, quantity, size, unit, size_category FROM basket_items ORDER BY basket_id, sort_order, id'
      );
      const itemsByBasketId = new Map<number, BasketItem[]>();

      itemRows.forEach((row) => {
        const items = itemsByBasketId.get(row.basket_id) ?? [];
        items.push({
          id: row.id,
          product: row.product,
          price: row.price,
          quantity: row.quantity,
          size: row.size,
          unit: row.unit,
          sizeCategory: toSizeCategory(row.size_category),
        });
        itemsByBasketId.set(row.basket_id, items);
      });

      const loadedState: BasketState = {
        baskets: basketRows.map((row) => ({
          id: row.id,
          expanded: false,
          product: row.product,
          price: row.price,
          quantity: row.quantity,
          size: row.size,
          unit: row.unit,
          sizeCategory: toSizeCategory(row.size_category),
          createdAt: row.created_at,
          items: itemsByBasketId.get(row.id) ?? [],
        })),
      };

      if (active) {
        stateRef.current = loadedState;
        setState(loadedState);
        setStorageError(null);
        setIsReady(true);
      }
    };

    void loadBaskets().catch((error: unknown) => {
      if (active) setStorageError(`Could not load saved baskets: ${getErrorMessage(error)}`);
    });

    return () => {
      active = false;
    };
  }, [db]);

  const enqueueWrite = (operation: () => Promise<BasketState>) => {
    if (!isReady) return;

    const queuedWrite = writeQueueRef.current.then(async () => {
      const nextState = await operation();
      stateRef.current = nextState;
      setState(nextState);
      setStorageError(null);
    });

    writeQueueRef.current = queuedWrite.catch((error: unknown) => {
      setStorageError(`Could not save your changes: ${getErrorMessage(error)}`);
    });
  };

  const addBasket = () => {
    enqueueWrite(async () => {
      const current = stateRef.current;
      const createdAt = new Date().toISOString();
      if (current.baskets.length === 0) {
        await db.runAsync("DELETE FROM sqlite_sequence WHERE name = 'baskets'");
      }
      const result = await db.runAsync(
        'INSERT INTO baskets (sort_order, unit, size_category, created_at) VALUES (?, ?, ?, ?)',
        current.baskets.length,
        'ml',
        'food',
        createdAt
      );
      const basket: Basket = {
        id: result.lastInsertRowId,
        expanded: false,
        product: '',
        price: '',
        quantity: '',
        size: '',
        unit: 'ml',
        sizeCategory: 'food',
        createdAt,
        items: [],
      };

      return { ...stateRef.current, baskets: [...stateRef.current.baskets, basket] };
    });
  };

  const toggleBasket = (id: number) => {
    if (!isReady) return;
    const nextState: BasketState = {
      ...stateRef.current,
      baskets: stateRef.current.baskets.map((basket) =>
        basket.id === id ? { ...basket, expanded: !basket.expanded } : basket
      ),
    };
    stateRef.current = nextState;
    setState(nextState);
  };

  const removeBasket = (id: number) => {
    enqueueWrite(async () => {
      const current = stateRef.current;
      const baskets = current.baskets.filter((basket) => basket.id !== id);
      await db.withTransactionAsync(async () => {
        await db.runAsync('DELETE FROM baskets WHERE id = ?', id);
        if (baskets.length === 0) {
          await db.runAsync("DELETE FROM sqlite_sequence WHERE name = 'baskets'");
        }
        for (let index = 0; index < baskets.length; index += 1) {
          await db.runAsync('UPDATE baskets SET sort_order = ? WHERE id = ?', index, baskets[index].id);
        }
      });
      return { ...stateRef.current, baskets };
    });
  };

  const moveBasket = (id: number, targetIndex: number) => {
    enqueueWrite(async () => {
      const current = stateRef.current;
      const sourceIndex = current.baskets.findIndex((basket) => basket.id === id);
      if (sourceIndex < 0) return current;

      const baskets = [...current.baskets];
      const [moved] = baskets.splice(sourceIndex, 1);
      const destination = Math.max(0, Math.min(baskets.length, targetIndex));
      baskets.splice(destination, 0, moved);
      await db.withTransactionAsync(async () => {
        for (let index = 0; index < baskets.length; index += 1) {
          await db.runAsync('UPDATE baskets SET sort_order = ? WHERE id = ?', index, baskets[index].id);
        }
      });
      return { ...stateRef.current, baskets };
    });
  };

  const updateBasket: BasketContextValue['updateBasket'] = (id, field, value) => {
    if (!isReady) return;

    const columns = {
      product: 'product',
      price: 'price',
      quantity: 'quantity',
      size: 'size',
      unit: 'unit',
      sizeCategory: 'size_category',
    } as const;

    const nextState: BasketState = {
      ...stateRef.current,
      baskets: stateRef.current.baskets.map((basket) =>
        basket.id === id ? { ...basket, [field]: value } : basket
      ),
    };
    stateRef.current = nextState;
    setState(nextState);

    enqueueWrite(async () => {
      await db.runAsync(`UPDATE baskets SET ${columns[field]} = ? WHERE id = ?`, value, id);
      return stateRef.current;
    });
  };

  const addItem = (id: number) => {
    enqueueWrite(async () => {
      const current = stateRef.current;
      const basket = current.baskets.find((item) => item.id === id);
      if (!basket?.product.trim()) return current;

      let itemId = 0;
      await db.withTransactionAsync(async () => {
        const result = await db.runAsync(
          'INSERT INTO basket_items (basket_id, sort_order, product, price, quantity, size, unit, size_category) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
          basket.id,
          basket.items.length,
          basket.product.trim(),
          basket.price.trim(),
          basket.quantity,
          basket.size.trim(),
          basket.unit,
          basket.sizeCategory
        );
        itemId = result.lastInsertRowId;
        await db.runAsync(
          "UPDATE baskets SET product = '', price = '', quantity = '', size = '', unit = 'ml', size_category = 'food' WHERE id = ?",
          id
        );
      });

      const item: BasketItem = {
        id: itemId,
        product: basket.product.trim(),
        price: basket.price.trim(),
        quantity: basket.quantity,
        size: basket.size.trim(),
        unit: basket.unit,
        sizeCategory: basket.sizeCategory,
      };

      return {
        ...stateRef.current,
        baskets: stateRef.current.baskets.map((currentBasket) =>
          currentBasket.id === id
            ? {
                ...currentBasket,
                items: [...currentBasket.items, item],
                product: '',
                price: '',
                quantity: '',
                size: '',
                unit: 'ml',
                sizeCategory: 'food',
              }
            : currentBasket
        ),
      };
    });
  };

  const updateItem = (
    basketId: number,
    itemId: number,
    updates: BasketItemUpdate
  ) => {
    const product = updates.product.trim();
    if (!product) return;

    enqueueWrite(async () => {
      const current = stateRef.current;
      const basket = current.baskets.find((item) => item.id === basketId);
      if (!basket?.items.some((item) => item.id === itemId)) return current;

      const savedItem = {
        ...updates,
        product,
        price: updates.price.trim(),
        size: updates.size.trim(),
      };
      await db.runAsync(
        'UPDATE basket_items SET product = ?, price = ?, quantity = ?, size = ?, unit = ?, size_category = ? WHERE id = ? AND basket_id = ?',
        savedItem.product,
        savedItem.price,
        savedItem.quantity,
        savedItem.size,
        savedItem.unit,
        savedItem.sizeCategory,
        itemId,
        basketId
      );

      return {
        ...current,
        baskets: current.baskets.map((currentBasket) =>
          currentBasket.id === basketId
            ? {
                ...currentBasket,
                items: currentBasket.items.map((item) =>
                  item.id === itemId ? { ...item, ...savedItem } : item
                ),
              }
            : currentBasket
        ),
      };
    });
  };

  const removeItem = (basketId: number, itemId: number) => {
    enqueueWrite(async () => {
      const current = stateRef.current;
      const basket = current.baskets.find((item) => item.id === basketId);
      if (!basket) return current;
      const items = basket.items.filter((item) => item.id !== itemId);

      await db.withTransactionAsync(async () => {
        await db.runAsync('DELETE FROM basket_items WHERE id = ? AND basket_id = ?', itemId, basketId);
        for (let index = 0; index < items.length; index += 1) {
          await db.runAsync(
            'UPDATE basket_items SET sort_order = ? WHERE id = ? AND basket_id = ?',
            index,
            items[index].id,
            basketId
          );
        }
      });

      return {
        ...stateRef.current,
        baskets: stateRef.current.baskets.map((currentBasket) =>
          currentBasket.id === basketId ? { ...currentBasket, items } : currentBasket
        ),
      };
    });
  };

  return (
    <BasketContext.Provider
      value={{
        baskets: state.baskets,
        isReady,
        storageError,
        addBasket,
        toggleBasket,
        removeBasket,
        moveBasket,
        updateBasket,
        addItem,
        updateItem,
        removeItem,
      }}>
      {children}
    </BasketContext.Provider>
  );
}

export function useBaskets() {
  const context = useContext(BasketContext);
  if (!context) throw new Error('useBaskets must be used within BasketProvider');
  return context;
}
