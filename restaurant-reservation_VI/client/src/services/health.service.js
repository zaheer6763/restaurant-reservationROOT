import axiosInstance from './axiosInstance';

/**
 * Example service module — demonstrates the pattern every feature
 * service (reservationService, restaurantService, authService, ...)
 * should follow: thin wrapper functions around axiosInstance, one
 * file per resource, returning `response.data` directly.
 */
export const getHealth = async () => {
  const { data } = await axiosInstance.get('/health');
  return data;
};
