// ============================================================
// Redux Bookings Slice (store/slices/bookingSlice.js)
// Customer/Vendor/Admin ki bookings list aur live Socket.io status updates.
// ============================================================

import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import api, { getErrorMessage } from '../../services/api';

export const fetchMyBookings = createAsyncThunk(
  'bookings/fetchMy',
  async (status, { rejectWithValue }) => {
    try {
      const { data } = await api.get('/bookings/my', {
        params: status && status !== 'All' ? { status } : {},
      });
      return data.bookings;
    } catch (err) {
      return rejectWithValue(getErrorMessage(err));
    }
  }
);

const bookingSlice = createSlice({
  name: 'bookings',
  initialState: {
    items: [],
    loading: false,
    error: null,
  },
  reducers: {
    upsertBookingStatus(state, action) {
      const { bookingId, status, paymentStatus, cancellationReason, statusHistory } = action.payload;
      const idx = state.items.findIndex((b) => b._id === bookingId);
      if (idx !== -1) {
        state.items[idx] = {
          ...state.items[idx],
          status,
          ...(paymentStatus ? { paymentStatus } : {}),
          ...(cancellationReason !== undefined ? { cancellationReason } : {}),
          ...(statusHistory ? { statusHistory } : {}),
        };
      }
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchMyBookings.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchMyBookings.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload;
      })
      .addCase(fetchMyBookings.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });
  },
});

export const { upsertBookingStatus } = bookingSlice.actions;
export default bookingSlice.reducer;
