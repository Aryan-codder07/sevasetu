// ============================================================
// Redux Services Slice (store/slices/serviceSlice.js)
// Home services marketplace list, filters, pagination & detail view state.
// ============================================================

import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import api, { getErrorMessage } from '../../services/api';

export const fetchServices = createAsyncThunk(
  'services/fetchAll',
  async (params = {}, { rejectWithValue }) => {
    try {
      const { data } = await api.get('/services', { params });
      return data;
    } catch (err) {
      return rejectWithValue(getErrorMessage(err));
    }
  }
);

export const fetchServiceById = createAsyncThunk(
  'services/fetchOne',
  async (id, { rejectWithValue }) => {
    try {
      const { data } = await api.get(`/services/${id}`);
      return data;
    } catch (err) {
      return rejectWithValue(getErrorMessage(err));
    }
  }
);

const serviceSlice = createSlice({
  name: 'services',
  initialState: {
    items: [],
    pagination: { total: 0, page: 1, limit: 12, pages: 0 },
    current: null,
    reviews: [],
    loading: false,
    error: null,
  },
  reducers: {
    clearCurrentService(state) {
      state.current = null;
      state.reviews = [];
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchServices.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchServices.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload.services;
        state.pagination = action.payload.pagination;
      })
      .addCase(fetchServices.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(fetchServiceById.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchServiceById.fulfilled, (state, action) => {
        state.loading = false;
        state.current = action.payload.service;
        state.reviews = action.payload.reviews;
      })
      .addCase(fetchServiceById.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });
  },
});

export const { clearCurrentService } = serviceSlice.actions;
export default serviceSlice.reducer;
