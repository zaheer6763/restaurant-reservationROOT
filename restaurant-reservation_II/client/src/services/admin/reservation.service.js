import axiosInstance from '../axiosInstance';

/**
 * filters: { date?, status?, search?, page?, limit?, sortBy?, sortOrder? }
 * Returns { reservations, meta } — meta is the pagination info from
 * the backend (page, limit, total, totalPages, hasNextPage, hasPrevPage).
 */
export const getAllReservations = async (filters = {}) => {
  const params = {};
  if (filters.date) params.date = filters.date;
  if (filters.status) params.status = filters.status;
  if (filters.search) params.search = filters.search;
  if (filters.page) params.page = filters.page;
  if (filters.limit) params.limit = filters.limit;
  if (filters.sortBy) params.sortBy = filters.sortBy;
  if (filters.sortOrder) params.sortOrder = filters.sortOrder;

  const { data } = await axiosInstance.get('/admin/reservations', { params });
  return { reservations: data.data.reservations, meta: data.meta };
};

export const updateReservationStatus = async ({ reservationId, status }) => {
  const { data } = await axiosInstance.patch(`/admin/reservations/${reservationId}`, { status });
  return data.data.reservation;
};

export const adminCancelReservation = async (reservationId) => {
  const { data } = await axiosInstance.delete(`/admin/reservations/${reservationId}`);
  return data.data.reservation;
};

/**
 * Downloads a CSV of every reservation matching the given filters
 * (date/status/search — no pagination, the export covers everything
 * the filters match). Fetched as a blob so the browser's native
 * download flow can take over with the right filename.
 */
export const exportReservationsCsv = async (filters = {}) => {
  const params = {};
  if (filters.date) params.date = filters.date;
  if (filters.status) params.status = filters.status;
  if (filters.search) params.search = filters.search;

  let response;
  try {
    response = await axiosInstance.get('/admin/reservations/export', {
      params,
      responseType: 'blob',
    });
  } catch (err) {
    // With responseType: 'blob', an error response body also arrives as
    // a Blob rather than parsed JSON, so the shared axios error
    // interceptor's `data?.message` extraction doesn't apply here —
    // read and parse it manually instead.
    const rawBlob = err?.raw?.response?.data;
    if (rawBlob instanceof Blob) {
      try {
        const text = await rawBlob.text();
        const parsed = JSON.parse(text);
        throw { statusCode: err.statusCode, message: parsed.message || err.message };
      } catch {
        // fall through to the generic error below
      }
    }
    throw { statusCode: err.statusCode, message: err.message || 'Export failed' };
  }

  const blob = new Blob([response.data], { type: 'text/csv' });
  const url = window.URL.createObjectURL(blob);

  const disposition = response.headers['content-disposition'];
  const match = disposition && disposition.match(/filename="(.+)"/);

  const link = document.createElement('a');
  link.href = url;
  link.download = match ? match[1] : 'reservations-export.csv';
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
};
