// src/context/CartContext.tsx
import React, { createContext, useContext } from 'react';
import { useCartStore } from '../store/cartStore';

export interface CartItem {
  productId: string;
  name: string;
  code: string;
  price: number;
  image: string;
  quantity: number;
}

interface CartContextType {
  addToCart: (item: CartItem) => void;
}

export const CartContext = createContext<CartContextType | undefined>(undefined);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const addItem = useCartStore((s) => s.addItem);

  const addToCart = (item: CartItem) => {
    addItem({
      _id: item.productId,
      name: item.name,
      price: item.price,
      gst: 18,
    });
  };

  return (
    <CartContext.Provider value={{ addToCart }}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  const addItem = useCartStore((s) => s.addItem);

  const addToCartDirect = (item: CartItem) => {
    addItem({
      _id: item.productId,
      name: item.name,
      price: item.price,
      gst: 18,
    });
  };

  if (!context) {
    return { addToCart: addToCartDirect };
  }
  return context;
}
