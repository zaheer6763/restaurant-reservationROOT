import { useAuthContext } from '@context/AuthContext';

/**
 * Thin re-export so components import `useAuth` from `@hooks` rather
 * than reaching into `@context` directly — keeps the public hook
 * surface in one predictable place.
 */
export const useAuth = () => useAuthContext();
