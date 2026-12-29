// ============================================================
// Redux Auth Slice (store/slices/authSlice.js)
// Logged-in user, JWT token, login, register, OTP verify & logout
// state ko poore app me share karta hai (aur localStorage me save rakhta hai).
// ============================================================

import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import api, { getErrorMessage } from '../../services/api';
import { disconnectSocket } from '../../services/socket';

const savedUser = (() => {
  try {
    return JSON.parse(localStorage.getItem('sevasetu_user') || 'null');
  } catch {
    return null;
  }
})();

const savedToken = localStorage.getItem('sevasetu_token') || null;

export const registerUser = createAsyncThunk('auth/register', async (payload, { rejectWithValue }) => {
  try {
    const { data } = await api.post('/auth/register', payload);
    localStorage.setItem('sevasetu_token', data.token);
    localStorage.setItem('sevasetu_user', JSON.stringify(data.user));
    return data;
  } catch (err) {
    return rejectWithValue(getErrorMessage(err));
  }
});

export const loginUser = createAsyncThunk('auth/login', async (payload, { rejectWithValue }) => {
  try {
    const { data } = await api.post('/auth/login', payload);
    localStorage.setItem('sevasetu_token', data.token);
    localStorage.setItem('sevasetu_user', JSON.stringify(data.user));
    return data;
  } catch (err) {
    return rejectWithValue(getErrorMessage(err));
  }
});

export const verifyLoginOtp = createAsyncThunk(
  'auth/verifyLoginOtp',
  async (payload, { rejectWithValue }) => {
    try {
      const { data } = await api.post('/auth/login-otp/verify', payload);
      localStorage.setItem('sevasetu_token', data.token);
      localStorage.setItem('sevasetu_user', JSON.stringify(data.user));
      return data;
    } catch (err) {
      return rejectWithValue(getErrorMessage(err));
    }
  }
);

export const fetchMe = createAsyncThunk('auth/me', async (_, { rejectWithValue }) => {
  try {
    const { data } = await api.get('/auth/me');
    localStorage.setItem('sevasetu_user', JSON.stringify(data.user));
    return data.user;
  } catch (err) {
    localStorage.removeItem('sevasetu_token');
    localStorage.removeItem('sevasetu_user');
    return rejectWithValue(getErrorMessage(err));
  }
});

const authSlice = createSlice({
  name: 'auth',
  initialState: {
    user: savedUser,
    token: savedToken,
    loading: false,
    error: null,
  },
  reducers: {
    logout(state) {
      state.user = null;
      state.token = null;
      state.error = null;
      localStorage.removeItem('sevasetu_token');
      localStorage.removeItem('sevasetu_user');
      disconnectSocket();
    },
    setUser(state, action) {
      state.user = action.payload;
      localStorage.setItem('sevasetu_user', JSON.stringify(action.payload));
    },
    clearAuthError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(registerUser.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(registerUser.fulfilled, (state, action) => {
        state.loading = false;
        state.user = action.payload.user;
        state.token = action.payload.token;
      })
      .addCase(registerUser.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(loginUser.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(loginUser.fulfilled, (state, action) => {
        state.loading = false;
        state.user = action.payload.user;
        state.token = action.payload.token;
      })
      .addCase(loginUser.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(verifyLoginOtp.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(verifyLoginOtp.fulfilled, (state, action) => {
        state.loading = false;
        state.user = action.payload.user;
        state.token = action.payload.token;
      })
      .addCase(verifyLoginOtp.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(fetchMe.fulfilled, (state, action) => {
        state.user = action.payload;
      })
      .addCase(fetchMe.rejected, (state) => {
        state.user = null;
        state.token = null;
      });
  },
});

export const { logout, setUser, clearAuthError } = authSlice.actions;
export default authSlice.reducer;
