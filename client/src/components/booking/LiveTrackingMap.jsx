// ============================================================
// Live Tracking Map (components/booking/LiveTrackingMap.jsx)
// Dual-mode map (OpenStreetMap + Leaflet free default, or Google Maps if key set).
// Vendor GPS Socket.io se broadcast karta hai aur customer live pin + ETA dekhta hai.
// ============================================================

import React, { useEffect, useState, useRef } from 'react';
import { GoogleMap, Marker, useJsApiLoader } from '@react-google-maps/api';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Navigation, Radio, MapPin, AlertTriangle } from 'lucide-react';
import toast from 'react-hot-toast';
import { INDIA_CENTER, haversineKm } from '../../constants/dehradun';
import { getSocket } from '../../services/socket';

const MAPS_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
const HAS_MAPS_KEY = Boolean(MAPS_KEY && !MAPS_KEY.includes('your_google_maps'));

const createPinIcon = (label, bgColor) =>
  L.divIcon({
    className: 'sevasetu-map-pin',
    html: `<div style="
      width: 34px; height: 34px; border-radius: 9999px;
      background: ${bgColor}; color: #fff; font-weight: 800; font-size: 13px;
      display: flex; align-items: center; justify-content: center;
      border: 3px solid #fff; box-shadow: 0 4px 12px rgba(15,23,42,0.35);
    ">${label}</div>`,
    iconSize: [34, 34],
    iconAnchor: [17, 17],
    popupAnchor: [0, -18],
  });

function OpenStreetMapCanvas({ vendorPos, customerPos }) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const vendorMarkerRef = useRef(null);
  const customerMarkerRef = useRef(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const initialCenter =
      vendorPos?.lat && vendorPos?.lng
        ? [vendorPos.lat, vendorPos.lng]
        : customerPos?.lat && customerPos?.lng
        ? [customerPos.lat, customerPos.lng]
        : [INDIA_CENTER.lat, INDIA_CENTER.lng];

    const map = L.map(containerRef.current, {
      center: initialCenter,
      zoom: vendorPos?.lat || customerPos?.lat ? 14 : 5,
      scrollWheelZoom: false,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(map);

    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      vendorMarkerRef.current = null;
      customerMarkerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const points = [];

    if (vendorPos?.lat && vendorPos?.lng) {
      const latlng = [vendorPos.lat, vendorPos.lng];
      points.push(latlng);
      if (!vendorMarkerRef.current) {
        vendorMarkerRef.current = L.marker(latlng, {
          icon: createPinIcon('V', '#0f766e'),
        })
          .bindPopup('<strong>Service Provider</strong><br/>Live GPS Location')
          .addTo(map);
      } else {
        vendorMarkerRef.current.setLatLng(latlng);
      }
    }

    if (customerPos?.lat && customerPos?.lng) {
      const latlng = [customerPos.lat, customerPos.lng];
      points.push(latlng);
      if (!customerMarkerRef.current) {
        customerMarkerRef.current = L.marker(latlng, {
          icon: createPinIcon('C', '#d97706'),
        })
          .bindPopup('<strong>Service Address</strong><br/>Customer Location')
          .addTo(map);
      } else {
        customerMarkerRef.current.setLatLng(latlng);
      }
    }

    if (points.length === 2) {
      map.fitBounds(points, { padding: [45, 45], maxZoom: 16 });
    } else if (points.length === 1) {
      map.setView(points[0], 15, { animate: true });
    }
  }, [vendorPos, customerPos]);

  return (
    <div
      ref={containerRef}
      style={{ width: '100%', height: '290px', borderRadius: '0.75rem', zIndex: 0 }}
      className="overflow-hidden border border-slate-200"
    />
  );
}

function GoogleMapCanvas({ vendorPos, customerPos }) {
  const { isLoaded, loadError } = useJsApiLoader({
    googleMapsApiKey: MAPS_KEY,
  });

  if (loadError) {
    return (
      <div className="flex h-64 flex-col items-center justify-center rounded-xl bg-rose-50 p-4 text-center text-xs text-rose-700">
        <AlertTriangle className="mb-2 h-6 w-6" />
        Failed to load Google Maps. Check your <code>VITE_GOOGLE_MAPS_API_KEY</code> restrictions.
      </div>
    );
  }

  if (!isLoaded) {
    return (
      <div className="flex h-64 items-center justify-center rounded-xl bg-slate-100 text-sm text-slate-500">
        Loading Google Maps...
      </div>
    );
  }

  const center =
    vendorPos?.lat && vendorPos?.lng
      ? { lat: vendorPos.lat, lng: vendorPos.lng }
      : customerPos?.lat && customerPos?.lng
      ? { lat: customerPos.lat, lng: customerPos.lng }
      : INDIA_CENTER;

  return (
    <GoogleMap
      mapContainerStyle={{ width: '100%', height: '290px', borderRadius: '0.75rem' }}
      center={center}
      zoom={14}
      options={{ streetViewControl: false, mapTypeControl: false, fullscreenControl: true }}
    >
      {vendorPos?.lat && vendorPos?.lng && (
        <Marker
          position={{ lat: vendorPos.lat, lng: vendorPos.lng }}
          label={{ text: 'V', color: '#ffffff', fontWeight: 'bold' }}
          title="Vendor Live Location"
        />
      )}
      {customerPos?.lat && customerPos?.lng && (
        <Marker
          position={{ lat: customerPos.lat, lng: customerPos.lng }}
          label={{ text: 'C', color: '#ffffff', fontWeight: 'bold' }}
          title="Customer Location"
        />
      )}
    </GoogleMap>
  );
}

export default function LiveTrackingMap({ booking, role }) {
  const [vendorPos, setVendorPos] = useState(
    booking.vendorLocation?.lat ? booking.vendorLocation : null
  );
  const [sharing, setSharing] = useState(false);
  const watchIdRef = useRef(null);

  const canTrack = ['Accepted', 'On-The-Way', 'In-Progress'].includes(booking.status);

  const etaInfo = (() => {
    if (!vendorPos?.lat || !vendorPos?.lng || !booking.customerLocation?.lat || !booking.customerLocation?.lng) {
      return null;
    }
    const km = haversineKm(
      vendorPos.lat,
      vendorPos.lng,
      booking.customerLocation.lat,
      booking.customerLocation.lng
    );
    const mins = Math.max(2, Math.round((km / 25) * 60)); // ~25 km/h city speed
    return { km: Math.round(km * 10) / 10, mins };
  })();

  useEffect(() => {
    setVendorPos(booking.vendorLocation?.lat ? booking.vendorLocation : null);
  }, [booking.vendorLocation]);

  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;

    const handler = (data) => {
      if (data.bookingId === booking._id) {
        setVendorPos({ lat: data.lat, lng: data.lng, updatedAt: data.updatedAt });
      }
    };

    socket.on('location_updated', handler);
    return () => {
      socket.off('location_updated', handler);
    };
  }, [booking._id]);

  useEffect(() => {
    return () => {
      if (watchIdRef.current !== null && navigator.geolocation) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
    };
  }, []);

  const startSharingGps = () => {
    if (!navigator.geolocation) {
      toast.error('Geolocation is not supported by your browser.');
      return;
    }
    const socket = getSocket();
    if (!socket) {
      toast.error('Real-time connection unavailable. Please refresh.');
      return;
    }

    setSharing(true);
    toast.success('Live GPS sharing started!');

    watchIdRef.current = navigator.geolocation.watchPosition(
      (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        setVendorPos({ lat, lng, updatedAt: new Date().toISOString() });
        socket.emit('vendor_location_update', { bookingId: booking._id, lat, lng });
      },
      (err) => {
        toast.error(`GPS error: ${err.message}`);
        stopSharingGps();
      },
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 15000 }
    );
  };

  const stopSharingGps = () => {
    if (watchIdRef.current !== null && navigator.geolocation) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    setSharing(false);
  };

  if (!canTrack) {
    return (
      <div className="card p-5 text-center">
        <MapPin className="mx-auto h-8 w-8 text-slate-300" />
        <p className="mt-2 text-sm font-semibold text-slate-700">Live Tracking Unavailable</p>
        <p className="mt-1 text-xs text-slate-500">
          Live vendor location activates once the booking is accepted (Accepted / On-The-Way /
          In-Progress).
        </p>
      </div>
    );
  }

  return (
    <div className="card p-4 sm:p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <Navigation className="h-4 w-4 text-brand-700" /> Live Location Tracking
            <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
              {HAS_MAPS_KEY ? 'Google Maps' : 'OpenStreetMap Live'}
            </span>
          </h3>
          <p className="text-xs text-slate-500">
            {etaInfo ? (
              <span className="font-bold text-emerald-700">
                Vendor is ~{etaInfo.mins} min away ({etaInfo.km} km) •{' '}
              </span>
            ) : null}
            {vendorPos?.updatedAt
              ? `Last updated: ${new Date(vendorPos.updatedAt).toLocaleTimeString('en-IN')} (${vendorPos.lat.toFixed(4)}, ${vendorPos.lng.toFixed(4)})`
              : 'Showing India map — waiting for vendor to share live GPS...'}
          </p>
        </div>
        {role === 'vendor' && (
          <button
            type="button"
            onClick={sharing ? stopSharingGps : startSharingGps}
            className={sharing ? 'btn-danger py-1.5 text-xs' : 'btn-primary py-1.5 text-xs'}
          >
            <Radio className={`h-3.5 w-3.5 ${sharing ? 'animate-pulse' : ''}`} />
            {sharing ? 'Stop Live GPS' : 'Share Live GPS'}
          </button>
        )}
      </div>

      {HAS_MAPS_KEY ? (
        <GoogleMapCanvas vendorPos={vendorPos} customerPos={booking.customerLocation} />
      ) : (
        <OpenStreetMapCanvas vendorPos={vendorPos} customerPos={booking.customerLocation} />
      )}
    </div>
  );
}
