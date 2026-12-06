import { createContext, useContext } from 'react';
import type { SearchResult } from '../data/models';

export type Tab = 'chat' | 'browse' | 'business' | 'profile';

export type Route =
  | { type: 'history' | 'favorites' | 'settings' | 'about' | 'editProfile' | 'shopIntro' | 'admin' }
  | { type: 'access'; mode: 'signIn' | 'register' }
  | { type: 'product' | 'preview' | 'shop'; id: number }
  | { type: 'results'; result: SearchResult }
  | { type: 'shopForm'; fromIntro?: boolean }
  | { type: 'productForm'; id?: number }
  | { type: 'review' | 'moderation'; id: number; shop?: boolean };

interface Navigation {
  open(route: Route): void;
  replace(route: Route): void;
  back(): void;
  finishShopSetup(): void;
}

export const NavigationContext = createContext<Navigation | null>(null);

export function useNavigation() {
  const navigation = useContext(NavigationContext);
  if (!navigation) throw new Error('Navigation is unavailable.');
  return navigation;
}
