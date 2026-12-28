import { useQuery } from '@tanstack/react-query';
import { Capacitor } from '@capacitor/core';
import { paymentsApi } from '../api';
import { useAuthStore } from '../stores/authStore';

/** The iOS and Android builds show the balance only: digital goods there must go through the store's own billing. */
export const canBuyHere = !Capacitor.isNativePlatform();

export function useCredits() {
  const token = useAuthStore((s) => s.token);
  return useQuery({ queryKey: ['credits'], queryFn: paymentsApi.credits, enabled: !!token }).data;
}
