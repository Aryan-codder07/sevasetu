// ============================================================
// Frontend Constants & Helpers (constants/dehradun.js)
// 14 categories, 48 Indian cities, time slots, category HD image paths,
// Haversine GPS distance formula, aur INR / date formatters.
// ============================================================

export const SERVICE_CATEGORIES = [
  'Plumbing',
  'Electrical',
  'Cleaning',
  'Salon',
  'Tutor',
  'AC & Appliance',
  'Carpentry',
  'Painting',
  'Tiffin',
  'Pet Care',
  'Driver',
  'Puja',
  'Tech',
  'Shifting',
];

export const INDIA_CITIES = [
  'Delhi',
  'New Delhi',
  'Mumbai',
  'Bengaluru',
  'Hyderabad',
  'Pune',
  'Chennai',
  'Kolkata',
  'Ahmedabad',
  'Jaipur',
  'Chandigarh',
  'Lucknow',
  'Dehradun',
  'Haridwar',
  'Rishikesh',
  'Noida',
  'Gurugram',
  'Ghaziabad',
  'Faridabad',
  'Surat',
  'Vadodara',
  'Rajkot',
  'Indore',
  'Bhopal',
  'Nagpur',
  'Nashik',
  'Thane',
  'Kochi',
  'Thiruvananthapuram',
  'Coimbatore',
  'Mysuru',
  'Visakhapatnam',
  'Patna',
  'Ranchi',
  'Bhubaneswar',
  'Guwahati',
  'Amritsar',
  'Ludhiana',
  'Varanasi',
  'Agra',
  'Kanpur',
  'Prayagraj',
  'Shimla',
  'Srinagar',
  'Jammu',
  'Udaipur',
  'Jodhpur',
  'Panaji (Goa)',
];

export const DEHRADUN_LOCALITIES = [
  'Rajpur Road',
  'Clement Town',
  'Jakhan',
  'Ballupur',
  'Prem Nagar',
  'GMS Road',
  'Sahastradhara Road',
  'Race Course',
  'Subhash Nagar',
  'Karanpur',
  'Dharampur',
  'Patel Nagar',
  'Vasant Vihar',
  'Hathibarkala',
  'ISBT Dehradun',
  'Clock Tower (Paltan)',
  'Dalanwala',
  'Turner Road',
];

export const TIME_SLOTS = [
  '08:00 AM - 09:00 AM',
  '09:00 AM - 10:00 AM',
  '10:00 AM - 11:00 AM',
  '11:00 AM - 12:00 PM',
  '12:00 PM - 01:00 PM',
  '02:00 PM - 03:00 PM',
  '03:00 PM - 04:00 PM',
  '04:00 PM - 05:00 PM',
  '05:00 PM - 06:00 PM',
  '06:00 PM - 07:00 PM',
  '07:00 PM - 08:00 PM',
];

export const BOOKING_FLOW = ['Pending', 'Accepted', 'On-The-Way', 'In-Progress', 'Completed'];

export const ALL_INDIA_SUGGESTIONS = Array.from(
  new Set([...INDIA_CITIES, ...DEHRADUN_LOCALITIES])
);

export const DEHRADUN_CENTER = { lat: 30.3165, lng: 78.0322 };
export const INDIA_CENTER = { lat: 20.5937, lng: 78.9629 };

export const DEHRADUN_SERVICE_RADIUS_KM = 25;

export const LOCALITY_COORDS = {
  'Rajpur Road': { lat: 30.3547, lng: 78.068 },
  'Clement Town': { lat: 30.2683, lng: 78.0053 },
  Jakhan: { lat: 30.3627, lng: 78.0672 },
  Ballupur: { lat: 30.3338, lng: 78.016 },
  'Prem Nagar': { lat: 30.334, lng: 77.962 },
  'GMS Road': { lat: 30.309, lng: 78.0068 },
  'Sahastradhara Road': { lat: 30.3578, lng: 78.0906 },
  'Race Course': { lat: 30.3077, lng: 78.0468 },
  'Subhash Nagar': { lat: 30.2784, lng: 78.002 },
  Karanpur: { lat: 30.3248, lng: 78.0558 },
  Dharampur: { lat: 30.3036, lng: 78.0555 },
  'Patel Nagar': { lat: 30.3059, lng: 78.0209 },
  'Vasant Vihar': { lat: 30.3242, lng: 78.0066 },
  Hathibarkala: { lat: 30.3408, lng: 78.0552 },
  'ISBT Dehradun': { lat: 30.2896, lng: 77.9977 },
  'Clock Tower (Paltan)': { lat: 30.3244, lng: 78.0419 },
  Dalanwala: { lat: 30.3177, lng: 78.0546 },
  'Turner Road': { lat: 30.2756, lng: 78.0033 },
};

export const haversineKm = (lat1, lng1, lat2, lng2) => {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};

export const findNearestLocality = (lat, lng) => {
  let nearest = null;
  let minKm = Infinity;
  for (const name of DEHRADUN_LOCALITIES) {
    const coord = LOCALITY_COORDS[name];
    if (!coord) continue;
    const km = haversineKm(lat, lng, coord.lat, coord.lng);
    if (km < minKm) {
      minKm = km;
      nearest = name;
    }
  }
  return {
    locality: nearest,
    distanceKm: Number.isFinite(minKm) ? Math.round(minKm * 10) / 10 : null,
  };
};

export const CATEGORY_GRADIENTS = {
  Plumbing: 'from-sky-500 to-cyan-700',
  Electrical: 'from-amber-400 to-orange-600',
  Cleaning: 'from-emerald-400 to-teal-700',
  Salon: 'from-pink-400 to-rose-600',
  Tutor: 'from-indigo-500 to-violet-700',
  'AC & Appliance': 'from-blue-500 to-indigo-700',
  Carpentry: 'from-amber-600 to-stone-700',
  Painting: 'from-fuchsia-500 to-purple-700',
  Tiffin: 'from-orange-400 to-amber-700',
  'Pet Care': 'from-lime-500 to-emerald-700',
  Driver: 'from-slate-500 to-cyan-800',
  Puja: 'from-amber-500 to-red-700',
  Tech: 'from-cyan-500 to-indigo-800',
  Shifting: 'from-teal-500 to-slate-800',
};

export const CATEGORY_IMAGES = {
  Plumbing: '/images/cat-plumbing.jpg',
  Electrical: '/images/cat-electrical.jpg',
  Cleaning: '/images/cat-cleaning.jpg',
  Salon: '/images/cat-salon.jpg',
  Tutor: '/images/cat-tutor.jpg',
  'AC & Appliance': '/images/cat-ac.jpg',
  Carpentry: '/images/cat-carpentry.jpg',
  Painting: '/images/cat-painting.jpg',
  Tiffin: '/images/cat-tiffin.jpg',
  'Pet Care': '/images/cat-petcare.jpg',
  Driver: '/images/cat-driver.jpg',
  Puja: '/images/cat-puja.jpg',
  Tech: '/images/cat-tech.jpg',
  Shifting: '/images/cat-shifting.jpg',
};

export const formatINR = (amount) =>
  `₹${Number(amount || 0).toLocaleString('en-IN', {
    maximumFractionDigits: 2,
  })}`;

export const formatDate = (dateStr) => {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
};
