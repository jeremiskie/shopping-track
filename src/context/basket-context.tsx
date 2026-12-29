import { createContext, useContext, useState, type ReactNode } from 'react';

export type BasketItem = {
  id: number;
  product: string;
  price: string;
  quantity: string;
  size: string;
  unit: string;
};

export type Basket = {
  id: number;
  expanded: boolean;
  product: string;
  price: string;
  quantity: string;
  size: string;
  unit: string;
  items: BasketItem[];
};

type BasketState = {
  baskets: Basket[];
  nextBasketId: number;
  nextItemId: number;
};

type BasketContextValue = {
  baskets: Basket[];
  addBasket: () => void;
  toggleBasket: (id: number) => void;
  removeBasket: (id: number) => void;
  moveBasket: (id: number, targetIndex: number) => void;
  updateBasket: (
    id: number,
    field: 'product' | 'price' | 'quantity' | 'size' | 'unit',
    value: string
  ) => void;
  addItem: (id: number) => void;
  removeItem: (basketId: number, itemId: number) => void;
};

const BasketContext = createContext<BasketContextValue | null>(null);

export function BasketProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<BasketState>({
    baskets: [],
    nextBasketId: 1,
    nextItemId: 1,
  });

  const addBasket = () => {
    setState((current) => {
      const id = current.nextBasketId;
      return {
        ...current,
        baskets: [
          ...current.baskets,
          {
            id,
            expanded: false,
            product: '',
            price: '',
            quantity: '',
            size: '',
            unit: 'ml',
            items: [],
          },
        ],
        nextBasketId: id + 1,
      };
    });
  };

  const toggleBasket = (id: number) => {
    setState((current) => ({
      ...current,
      baskets: current.baskets.map((basket) =>
        basket.id === id ? { ...basket, expanded: !basket.expanded } : basket
      ),
    }));
  };

  const removeBasket = (id: number) => {
    setState((current) => ({
      ...current,
      baskets: current.baskets.filter((basket) => basket.id !== id),
    }));
  };

  const moveBasket = (id: number, targetIndex: number) => {
    setState((current) => {
      const sourceIndex = current.baskets.findIndex((basket) => basket.id === id);
      if (sourceIndex < 0) return current;
      const baskets = [...current.baskets];
      const [moved] = baskets.splice(sourceIndex, 1);
      baskets.splice(targetIndex, 0, moved);
      return { ...current, baskets };
    });
  };

  const updateBasket = (
    id: number,
    field: 'product' | 'price' | 'quantity' | 'size' | 'unit',
    value: string
  ) => {
    setState((current) => ({
      ...current,
      baskets: current.baskets.map((basket) =>
        basket.id === id ? { ...basket, [field]: value } : basket
      ),
    }));
  };

  const addItem = (id: number) => {
    setState((current) => {
      const basketIndex = current.baskets.findIndex(
        (basket) => basket.id === id && basket.product.trim()
      );
      if (basketIndex < 0) return current;

      const basket = current.baskets[basketIndex];
      const baskets = [...current.baskets];
      baskets[basketIndex] = {
        ...basket,
        items: [
          ...basket.items,
          {
            id: current.nextItemId,
            product: basket.product.trim(),
            price: basket.price.trim(),
            quantity: basket.quantity.trim(),
            size: basket.size.trim(),
            unit: basket.unit,
          },
        ],
        product: '',
        price: '',
        quantity: '',
        size: '',
        unit: 'ml',
      };

      return {
        ...current,
        baskets,
        nextItemId: current.nextItemId + 1,
      };
    });
  };

  const removeItem = (basketId: number, itemId: number) => {
    setState((current) => ({
      ...current,
      baskets: current.baskets.map((basket) =>
        basket.id === basketId
          ? { ...basket, items: basket.items.filter((item) => item.id !== itemId) }
          : basket
      ),
    }));
  };

  return (
    <BasketContext.Provider
      value={{
        baskets: state.baskets,
        addBasket,
        toggleBasket,
        removeBasket,
        moveBasket,
        updateBasket,
        addItem,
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
