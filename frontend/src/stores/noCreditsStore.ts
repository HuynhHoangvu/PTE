import { create } from 'zustand';

/** Opened by the API client whenever the backend answers 402. */
export const useNoCredits = create<{ open: boolean }>(() => ({ open: false }));
export const showNoCredits = () => useNoCredits.setState({ open: true });
export const hideNoCredits = () => useNoCredits.setState({ open: false });
