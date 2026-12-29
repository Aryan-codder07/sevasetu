// ============================================================
// Live GPS & All-India Location Context (context/LocationContext.jsx)
// Login hote hi browser GPS se user ka Indian city/area auto-detect karta hai.
// Agar GPS fail/denied ho to Custom Location Picker Modal khol deta hai.
// ============================================================

import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { useSelector } from 'react-redux';
import { findNearestLocality } from '../constants/dehradun';

const storageKeyForUser = (userId) => `sevasetu_user_location_${userId}`;

const LocationContext = createContext(null);

const loadSavedLocation = (userId) => {
  if (!userId) return null;
  try {
    const raw = localStorage.getItem(storageKeyForUser(userId));
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;
    return parsed;
  } catch {
    return null;
  }
};

const reverseGeocodeIndia = async (lat, lng) => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(
        lat
      )}&lon=${encodeURIComponent(lng)}`,
      {
        signal: controller.signal,
        headers: { Accept: 'application/json' },
      }
    );
    if (!res.ok) return null;
    const data = await res.json();
    const addr = data?.address || {};
    const countryCode = String(addr.country_code || '').toLowerCase();
    const city =
      addr.city ||
      addr.town ||
      addr.state_district ||
      addr.county ||
      addr.village ||
      addr.state ||
      null;
    const area = addr.suburb || addr.neighbourhood || addr.quarter || addr.road || null;
    const state = addr.state || null;

    const cleanCity = city ? String(city).replace(/\s+District$/i, '').trim() : null;
    const label =
      area && cleanCity && area.toLowerCase() !== cleanCity.toLowerCase()
        ? `${area}, ${cleanCity}`
        : cleanCity && state && cleanCity.toLowerCase() !== state.toLowerCase()
        ? `${cleanCity}, ${state}`
        : cleanCity || area || state || null;

    return {
      countryCode,
      city: cleanCity,
      areaLabel: label,
      country: addr.country || '',
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
};

export function LocationProvider({ children }) {
  const user = useSelector((state) => state.auth.user);
  const userId = user?._id || null;

  const [locality, setLocality] = useState('All');
  const [mode, setMode] = useState('idle'); // 'idle' | 'detecting' | 'live' | 'custom' | 'out_of_area' | 'denied' | 'error'
  const [areaLabel, setAreaLabel] = useState('');
  const [coords, setCoords] = useState(null);
  const [distanceKm, setDistanceKm] = useState(null);
  const [errorMessage, setErrorMessage] = useState('');
  const [pickerOpen, setPickerOpen] = useState(false);

  const persist = useCallback(
    (next) => {
      if (!userId) return;
      try {
        localStorage.setItem(storageKeyForUser(userId), JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
    },
    [userId]
  );

  const setCustomLocality = useCallback(
    (selectedLocality) => {
      const clean = String(selectedLocality || '').trim();
      const finalValue = !clean || clean === 'All' || clean === 'All India' ? 'All' : clean;
      setLocality(finalValue);
      setMode('custom');
      setAreaLabel(finalValue === 'All' ? 'All India' : finalValue);
      setDistanceKm(null);
      setErrorMessage('');
      persist({
        locality: finalValue,
        mode: 'custom',
        areaLabel: finalValue === 'All' ? 'All India' : finalValue,
        coords: null,
        distanceKm: null,
      });
    },
    [persist]
  );

  const detectLiveLocation = useCallback(
    ({ openPickerOnFailure = false } = {}) => {
      if (!userId) return;

      if (typeof window === 'undefined' || !navigator.geolocation) {
        setMode('error');
        setErrorMessage('Geolocation is not supported by your browser. Please pick your city manually.');
        if (openPickerOnFailure) setPickerOpen(true);
        return;
      }

      setMode('detecting');
      setErrorMessage('');

      navigator.geolocation.getCurrentPosition(
        async (pos) => {
          const lat = pos.coords.latitude;
          const lng = pos.coords.longitude;
          const nextCoords = { lat, lng };
          setCoords(nextCoords);

          const geo = await reverseGeocodeIndia(lat, lng);

          if (geo) {
            if (geo.countryCode && geo.countryCode !== 'in') {
              setLocality('All');
              setMode('out_of_area');
              setAreaLabel(geo.areaLabel || geo.country || 'Outside India');
              setDistanceKm(null);
              setErrorMessage(
                `Your live location (${geo.areaLabel || geo.country}) is outside India. Please select any Indian city.`
              );
              persist({
                locality: 'All',
                mode: 'out_of_area',
                areaLabel: geo.areaLabel || geo.country || 'Outside India',
                coords: nextCoords,
                distanceKm: null,
              });
              if (openPickerOnFailure) setPickerOpen(true);
              return;
            }

            const detectedCity = geo.city || geo.areaLabel || 'India';
            const display = geo.areaLabel || detectedCity;
            setLocality(detectedCity);
            setMode('live');
            setAreaLabel(display);
            setDistanceKm(null);
            setErrorMessage('');
            persist({
              locality: detectedCity,
              mode: 'live',
              areaLabel: display,
              coords: nextCoords,
              distanceKm: null,
            });
            return;
          }

          // Fallback if Nominatim reverse geocoding is offline/blocked
          const nearest = findNearestLocality(lat, lng);
          if (nearest.locality && nearest.distanceKm !== null && nearest.distanceKm <= 25) {
            setLocality(nearest.locality);
            setMode('live');
            setAreaLabel(`${nearest.locality}, Uttarakhand`);
            setDistanceKm(nearest.distanceKm);
            setErrorMessage('');
            persist({
              locality: nearest.locality,
              mode: 'live',
              areaLabel: `${nearest.locality}, Uttarakhand`,
              coords: nextCoords,
              distanceKm: nearest.distanceKm,
            });
          } else {
            setMode('error');
            setErrorMessage(
              'GPS coordinates found, but city lookup is unavailable right now. Please select your city manually.'
            );
            if (openPickerOnFailure) setPickerOpen(true);
          }
        },
        (err) => {
          const isDenied = err?.code === 1;
          setMode(isDenied ? 'denied' : 'error');
          setErrorMessage(
            isDenied
              ? 'Location permission was denied. Please choose your Indian city or locality.'
              : 'Could not detect live location right now. Please select a custom city or locality.'
          );
          if (openPickerOnFailure) setPickerOpen(true);
        },
        {
          enableHighAccuracy: true,
          timeout: 8000,
          maximumAge: 60 * 1000,
        }
      );
    },
    [userId, persist]
  );

  // Trigger location fetch ONLY after login; reset on logout
  const prevUserIdRef = useRef(null);
  useEffect(() => {
    if (!userId) {
      prevUserIdRef.current = null;
      setLocality('All');
      setMode('idle');
      setAreaLabel('');
      setCoords(null);
      setDistanceKm(null);
      setErrorMessage('');
      setPickerOpen(false);
      return;
    }

    if (prevUserIdRef.current === userId) return;
    prevUserIdRef.current = userId;

    const saved = loadSavedLocation(userId);
    if (saved) {
      setLocality(saved.locality || 'All');
      setMode(saved.mode || 'custom');
      setAreaLabel(saved.areaLabel || '');
      setCoords(saved.coords || null);
      setDistanceKm(saved.distanceKm ?? null);
      setErrorMessage('');
      return;
    }

    // Fresh login without saved location: try live GPS first, open custom picker if it fails
    detectLiveLocation({ openPickerOnFailure: true });
  }, [userId, detectLiveLocation]);

  const value = {
    isLocationEnabled: Boolean(userId),
    locality,
    mode,
    areaLabel,
    coords,
    distanceKm,
    errorMessage,
    pickerOpen,
    setPickerOpen,
    detectLiveLocation,
    setCustomLocality,
  };

  return <LocationContext.Provider value={value}>{children}</LocationContext.Provider>;
}

export function useLocationContext() {
  const ctx = useContext(LocationContext);
  if (!ctx) {
    throw new Error('useLocationContext must be used inside LocationProvider');
  }
  return ctx;
}
