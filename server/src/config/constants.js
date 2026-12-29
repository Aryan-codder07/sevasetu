// ============================================================
// Platform Constants (config/constants.js)
// Poore backend ki fixed lists ek hi jagah rakhi gayi hain
// (14 categories, 48 Indian cities, slots, booking rules, 10% fee).
// ============================================================

// SevaSetu ki 14 home service categories
const SERVICE_CATEGORIES = [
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

// Popular Indian cities (All-India coverage ke liye)
const INDIA_CITIES = [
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

const DEHRADUN_LOCALITIES = [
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

const TIME_SLOTS = [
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

// Booking ke status ka complete lifecycle order
const BOOKING_STATUSES = [
  'Pending',
  'Accepted',
  'On-The-Way',
  'In-Progress',
  'Completed',
  'Cancelled',
];

const ACTIVE_SLOT_STATUSES = ['Pending', 'Accepted', 'On-The-Way', 'In-Progress'];

const CANCELLABLE_CUSTOMER_STATUSES = ['Pending', 'Accepted', 'On-The-Way'];

const VALID_VENDOR_TRANSITIONS = {
  Pending: ['Accepted', 'Cancelled'],
  Accepted: ['On-The-Way', 'In-Progress', 'Cancelled'],
  'On-The-Way': ['In-Progress', 'Cancelled'],
  'In-Progress': ['Completed'],
  Completed: [],
  Cancelled: [],
};

const USER_ROLES = ['customer', 'vendor', 'admin'];

const KYC_STATUSES = ['not_submitted', 'pending', 'approved', 'rejected'];

const PAYMENT_STATUSES = ['pending', 'paid', 'failed', 'refunded', 'cod_pending', 'cod_collected'];

const PAYMENT_METHODS = ['razorpay', 'cod'];

// Admin commission (10%) & Vendor accept timeout (5 minutes) — .env se override ho sakte hain
const ADMIN_COMMISSION_RATE = Number(process.env.ADMIN_COMMISSION_RATE || 0.1);
const BOOKING_ACCEPT_TIMEOUT_MINUTES = Number(process.env.BOOKING_ACCEPT_TIMEOUT_MINUTES || 5);

const DEHRADUN_CENTER = { lat: 30.3165, lng: 78.0322 };
const INDIA_CENTER = { lat: 20.5937, lng: 78.9629 };

module.exports = {
  SERVICE_CATEGORIES,
  INDIA_CITIES,
  DEHRADUN_LOCALITIES,
  TIME_SLOTS,
  BOOKING_STATUSES,
  ACTIVE_SLOT_STATUSES,
  CANCELLABLE_CUSTOMER_STATUSES,
  VALID_VENDOR_TRANSITIONS,
  USER_ROLES,
  KYC_STATUSES,
  PAYMENT_STATUSES,
  PAYMENT_METHODS,
  ADMIN_COMMISSION_RATE,
  BOOKING_ACCEPT_TIMEOUT_MINUTES,
  DEHRADUN_CENTER,
  INDIA_CENTER,
};
