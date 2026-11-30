import { createContext, useContext } from 'react';

/**
 * Ngu canh boi canh hien tai cua canh (v4.0): de nhan vat tu chon ghe/ban phu hop
 * (go co dien / hien dai / tang da ngoai troi) khi o tu the ngoi.
 */
export const BoiCanhHienTaiContext = createContext<string | null>(null);

export function useBoiCanhHienTai(): string | null {
  return useContext(BoiCanhHienTaiContext);
}

/** So frame lui the ten nhan vat khi canh mo dau Hoi (the ten Hoi + lop phu toi dang hien, v4.0) */
export const TreTheTenNhanVatContext = createContext<number>(0);

export function useTreTheTenNhanVat(): number {
  return useContext(TreTheTenNhanVatContext);
}
