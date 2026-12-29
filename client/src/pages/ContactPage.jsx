// ============================================================
// Contact Support Page (pages/ContactPage.jsx)
// Inquiry form (POST /api/contact), topic chips, searchable FAQs & hub map.
// ============================================================

import React, { useState, useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  MapPin,
  Phone,
  Mail,
  Clock,
  Send,
  CheckCircle2,
  ChevronDown,
  MessageCircle,
  ShieldCheck,
  Copy,
  Check,
  Search,
  Sparkles,
  RotateCcw,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api, { getErrorMessage } from '../services/api';
import TiltCard from '../components/common/TiltCard';
import RevealOnScroll from '../components/common/RevealOnScroll';
import PhoneLock3D from '../components/common/PhoneLock3D';

const DEHRADUN_HUBS = [
  { name: 'HQ · Rajpur Road', coords: [30.3408, 78.0537], note: 'SevaSetu Main Support Desk' },
  { name: 'Clement Town', coords: [30.2686, 78.0066], note: 'South Dehradun Service Hub' },
  { name: 'GMS Road', coords: [30.3082, 77.9974], note: 'West Dehradun Dispatch Zone' },
  { name: 'Race Course', coords: [30.3065, 78.0531], note: 'Central Dehradun Hub' },
];

const TOPIC_CHIPS = [
  { id: 'booking', label: 'Booking Help', subject: 'Booking Assistance Needed', tip: 'Share your Booking # (e.g. SS-...) for faster help.' },
  { id: 'kyc', label: 'Vendor KYC', subject: 'Vendor KYC Verification Query', tip: 'Mention your registered phone/email to speed up approval.' },
  { id: 'refund', label: 'Payment / Refund', subject: 'Razorpay Payment or Refund Query', tip: 'Include Razorpay Payment ID or Booking # if available.' },
  { id: 'partner', label: 'Partnership', subject: 'Local Dehradun Business Partnership', tip: 'Tell us about your team size & service categories.' },
  { id: 'feedback', label: 'Feedback', subject: 'Platform Feedback & Suggestion', tip: 'We love ideas to make SevaSetu better for Dehradun!' },
];

const FAQS = [
  {
    q: 'How fast does a vendor confirm my booking?',
    a: 'Every vendor has a strict 5-minute acceptance window. If they do not respond in time, the booking auto-cancels, the slot unlocks, and prepaid Razorpay orders trigger an automatic refund.',
  },
  {
    q: 'Can I cancel my booking after payment?',
    a: 'Yes! You can cancel freely anytime before the service status becomes In-Progress. Prepaid online payments initiate an automatic refund through Razorpay.',
  },
  {
    q: 'How do local Dehradun vendors join SevaSetu?',
    a: 'Register as a Service Vendor, submit your ID & address proof in the KYC tab, and once our Admin approves your profile you can publish services immediately.',
  },
  {
    q: 'Which payment methods are supported?',
    a: 'We support Razorpay (UPI, Credit/Debit Cards, NetBanking) and Cash on Delivery (COD). Every booking generates a downloadable PDF invoice.',
  },
  {
    q: 'Can I track my service provider live?',
    a: 'Yes! Once the vendor accepts your booking, real-time GPS tracking activates inside Booking Details using OpenStreetMap (or Google Maps when configured).',
  },
];

function InteractiveOfficeMap({ selectedHub }) {
  const ref = useRef(null);
  const mapRef = useRef(null);

  useEffect(() => {
    if (!ref.current || mapRef.current) return;
    const map = L.map(ref.current, {
      center: DEHRADUN_HUBS[0].coords,
      zoom: 13,
      scrollWheelZoom: false,
    });
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(map);

    DEHRADUN_HUBS.forEach((hub, i) => {
      const icon = L.divIcon({
        className: 'sevasetu-hub-pin',
        html: `<div style="
          width: ${i === 0 ? 40 : 30}px; height: ${i === 0 ? 40 : 30}px; border-radius: 9999px;
          background: ${i === 0 ? '#0f766e' : '#f59e0b'}; color: ${i === 0 ? '#fff' : '#0f172a'};
          font-weight: 800; font-size: ${i === 0 ? 13 : 11}px;
          display: flex; align-items: center; justify-content: center;
          border: 3px solid #fff; box-shadow: 0 6px 16px rgba(15,23,42,0.4);
        ">${i === 0 ? 'HQ' : i}</div>`,
        iconSize: [i === 0 ? 40 : 30, i === 0 ? 40 : 30],
        iconAnchor: [i === 0 ? 20 : 15, i === 0 ? 20 : 15],
      });

      const marker = L.marker(hub.coords, { icon }).bindPopup(
        `<strong>${hub.name}</strong><br/>${hub.note}`
      );
      marker.addTo(map);
      if (i === 0) marker.openPopup();
    });

    mapRef.current = map;
    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (mapRef.current && selectedHub) {
      mapRef.current.flyTo(selectedHub.coords, 14.5, { duration: 0.9 });
    }
  }, [selectedHub]);

  return (
    <div
      ref={ref}
      style={{ width: '100%', height: '270px', zIndex: 0 }}
      className="overflow-hidden rounded-2xl border border-slate-200"
    />
  );
}

const isSupportOpenNow = () => {
  const istHour = Number(
    new Intl.DateTimeFormat('en-IN', {
      hour: 'numeric',
      hour12: false,
      timeZone: 'Asia/Kolkata',
    }).format(new Date())
  );
  return istHour >= 8 && istHour < 20;
};

export default function ContactPage() {
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    subject: TOPIC_CHIPS[0].subject,
    message: '',
  });
  const [activeTopic, setActiveTopic] = useState(TOPIC_CHIPS[0].id);
  const [submitting, setSubmitting] = useState(false);
  const [submittedTicket, setSubmittedTicket] = useState('');
  const [copiedKey, setCopiedKey] = useState('');
  const [selectedHub, setSelectedHub] = useState(DEHRADUN_HUBS[0]);
  const [faqQuery, setFaqQuery] = useState('');
  const [openFaq, setOpenFaq] = useState(0);

  const openNow = isSupportOpenNow();
  const currentTopic = TOPIC_CHIPS.find((t) => t.id === activeTopic);
  const filteredFaqs = FAQS.filter(
    (f) =>
      !faqQuery.trim() ||
      f.q.toLowerCase().includes(faqQuery.toLowerCase()) ||
      f.a.toLowerCase().includes(faqQuery.toLowerCase())
  );

  const handleCopy = async (key, value, label) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      toast.success(`${label} copied!`);
      setTimeout(() => setCopiedKey(''), 1800);
    } catch {
      toast.error('Could not copy to clipboard.');
    }
  };

  const handleTopicClick = (topic) => {
    setActiveTopic(topic.id);
    setForm((prev) => ({ ...prev, subject: topic.subject }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const { data } = await api.post('/contact', form);
      toast.success(data.message);
      setSubmittedTicket(data.ticketId || 'RECEIVED');
      setForm({
        name: '',
        email: '',
        phone: '',
        subject: TOPIC_CHIPS[0].subject,
        message: '',
      });
      setActiveTopic(TOPIC_CHIPS[0].id);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const msgProgress = Math.min(100, (form.message.length / 2000) * 100);

  return (
    <div className="bg-slate-50">
      {/* Cinematic Hero Banner */}
      <section className="relative overflow-hidden bg-slate-950 text-white">
        <img
          src="/images/hero-dehradun.jpg"
          alt="Dehradun hills"
          className="animate-ken-burns pointer-events-none absolute inset-0 h-full w-full object-cover opacity-45"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-slate-950/90 via-brand-950/80 to-slate-950/70" />
        <div className="hero-bg-grid pointer-events-none absolute inset-0 opacity-45" />
        <div className="animate-aurora pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full bg-amber-400/20 blur-3xl" />

        <div className="relative mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="animate-fade-up grid items-center gap-8 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-1 text-xs font-semibold text-amber-200 backdrop-blur">
                <span className="relative flex h-2 w-2">
                  <span
                    className={`absolute inline-flex h-full w-full animate-ping rounded-full opacity-75 ${
                      openNow ? 'bg-emerald-400' : 'bg-amber-400'
                    }`}
                  />
                  <span
                    className={`relative inline-flex h-2 w-2 rounded-full ${
                      openNow ? 'bg-emerald-400' : 'bg-amber-400'
                    }`}
                  />
                </span>
                {openNow
                  ? 'Support Desk Online Now · Dehradun IST'
                  : 'After Hours · Replies by 8:00 AM IST'}
              </span>
              <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-5xl">
                Let&apos;s Talk,{' '}
                <span className="bg-gradient-to-r from-amber-300 to-teal-300 bg-clip-text text-transparent">
                  Dehradun.
                </span>
              </h1>
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-200/90 sm:text-base">
                Pick a topic below, copy our direct contact details in one click, fly across our
                Dehradun service hubs on the live map, or send a support ticket directly.
              </p>
              <div className="glass-dark mt-5 inline-flex items-center gap-3 rounded-2xl px-4 py-2.5">
                <MessageCircle className="h-5 w-5 text-amber-300" />
                <div>
                  <p className="text-xs font-bold text-white">Avg. Reply Time</p>
                  <p className="text-[11px] text-teal-200">Under 2 hrs during working hours</p>
                </div>
              </div>
            </div>
            <div className="hidden justify-center lg:col-span-5 lg:flex">
              <PhoneLock3D variant="hero" />
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        {/* 4 Interactive One-Click Copy Contact Cards */}
        <div className="relative z-10 -mt-16 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              key: 'address',
              icon: MapPin,
              title: 'Dehradun Office',
              value: 'Rajpur Road, Near Jakhan',
              copyValue: 'SevaSetu HQ, Rajpur Road, Near Jakhan Chowk, Dehradun, Uttarakhand 248001',
              sub: 'Dehradun, Uttarakhand 248001',
              accent: 'from-brand-600 to-teal-500',
            },
            {
              key: 'phone',
              icon: Phone,
              title: 'Phone Support',
              value: '+91 135 274 0000',
              copyValue: '+911352740000',
              sub: 'Mon – Sun, 8 AM to 9 PM',
              accent: 'from-amber-500 to-orange-500',
            },
            {
              key: 'email',
              icon: Mail,
              title: 'Email Us',
              value: 'support@sevasetu.in',
              copyValue: 'support@sevasetu.in',
              sub: 'Click card button to copy',
              accent: 'from-sky-500 to-indigo-500',
            },
            {
              key: 'hours',
              icon: Clock,
              title: 'Working Hours',
              value: '08:00 AM – 08:00 PM',
              copyValue: null,
              sub: 'Online bookings open 24×7',
              accent: 'from-emerald-500 to-teal-600',
            },
          ].map((item, idx) => (
            <RevealOnScroll key={item.key} delay={idx * 60}>
              <TiltCard maxTilt={9} scale={1.03} className="h-full rounded-2xl">
                <div className="card shine-on-hover flex h-full flex-col justify-between bg-white p-5 shadow-lg">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div
                        className={`inline-flex rounded-xl bg-gradient-to-br ${item.accent} p-2.5 text-white shadow-md`}
                      >
                        <item.icon className="h-5 w-5" />
                      </div>
                      {item.copyValue && (
                        <button
                          type="button"
                          onClick={() => handleCopy(item.key, item.copyValue, item.title)}
                          className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[10px] font-bold transition ${
                            copiedKey === item.key
                              ? 'border-emerald-300 bg-emerald-50 text-emerald-700'
                              : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-brand-400 hover:text-brand-700'
                          }`}
                        >
                          {copiedKey === item.key ? (
                            <>
                              <Check className="h-3 w-3" /> Copied
                            </>
                          ) : (
                            <>
                              <Copy className="h-3 w-3" /> Copy
                            </>
                          )}
                        </button>
                      )}
                    </div>
                    <p className="mt-3 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      {item.title}
                    </p>
                    <p className="mt-1 text-sm font-extrabold text-slate-900">{item.value}</p>
                  </div>
                  <p className="mt-1 text-xs text-slate-500">{item.sub}</p>
                </div>
              </TiltCard>
            </RevealOnScroll>
          ))}
        </div>

        {/* Main Interactive Split: Topic-Driven Form + Fly-To Map & Searchable FAQs */}
        <div className="mt-12 grid gap-8 lg:grid-cols-12">
          <RevealOnScroll className="lg:col-span-7">
            <div className="card overflow-hidden bg-white p-6 shadow-xl sm:p-8">
              {submittedTicket ? (
                <div className="animate-fade-up flex flex-col items-center py-10 text-center">
                  <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-400 to-teal-600 text-white shadow-xl">
                    <CheckCircle2 className="h-9 w-9" />
                  </div>
                  <h2 className="mt-5 text-2xl font-extrabold text-slate-900">
                    Ticket Created Successfully!
                  </h2>
                  <p className="mt-2 max-w-md text-sm text-slate-500">
                    Our Dehradun support desk has saved your message and will reply within 24 hours.
                  </p>
                  <div className="mt-5 inline-flex items-center gap-2 rounded-xl border border-dashed border-brand-400 bg-brand-50 px-5 py-2.5 font-mono text-sm font-extrabold text-brand-800">
                    Ref: {submittedTicket}
                    <button
                      type="button"
                      onClick={() => handleCopy('ticket', submittedTicket, 'Reference ID')}
                      className="rounded p-1 hover:bg-brand-100"
                    >
                      <Copy className="h-4 w-4" />
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSubmittedTicket('')}
                    className="btn-primary mt-6"
                  >
                    <RotateCcw className="h-4 w-4" /> Send Another Message
                  </button>
                </div>
              ) : (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="text-xl font-extrabold text-slate-900">
                        Send us a Message
                      </h2>
                      <p className="mt-0.5 text-xs text-slate-500">
                        Choose a quick topic to auto-fill your subject line.
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-3 py-1 text-[11px] font-bold text-brand-700">
                      <Sparkles className="h-3 w-3" /> Instant Ticket ID
                    </span>
                  </div>

                  {/* Interactive Topic Selector Chips */}
                  <div className="mt-5 flex flex-wrap gap-2">
                    {TOPIC_CHIPS.map((topic) => {
                      const active = activeTopic === topic.id;
                      return (
                        <button
                          key={topic.id}
                          type="button"
                          onClick={() => handleTopicClick(topic)}
                          className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition duration-200 ${
                            active
                              ? 'bg-gradient-to-r from-brand-700 to-teal-600 text-white shadow-md shadow-brand-900/20 -translate-y-0.5'
                              : 'border border-slate-200 bg-slate-50 text-slate-600 hover:border-brand-400 hover:bg-brand-50 hover:text-brand-800'
                          }`}
                        >
                          {topic.label}
                        </button>
                      );
                    })}
                  </div>

                  {currentTopic && (
                    <p className="mt-3 rounded-xl border border-amber-200 bg-amber-50/70 px-3.5 py-2 text-xs font-medium text-amber-900">
                      Tip: {currentTopic.tip}
                    </p>
                  )}

                  <form onSubmit={handleSubmit} className="mt-5 space-y-4">
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <label className="label-text">Full Name</label>
                        <input
                          type="text"
                          value={form.name}
                          onChange={(e) => setForm({ ...form, name: e.target.value })}
                          placeholder="Your name"
                          className="input-field"
                          required
                          minLength={2}
                        />
                      </div>
                      <div>
                        <label className="label-text">Phone Number (Optional)</label>
                        <input
                          type="tel"
                          value={form.phone}
                          onChange={(e) => setForm({ ...form, phone: e.target.value })}
                          placeholder="9876543210"
                          className="input-field"
                        />
                      </div>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <label className="label-text">Email Address</label>
                        <input
                          type="email"
                          value={form.email}
                          onChange={(e) => setForm({ ...form, email: e.target.value })}
                          placeholder="you@example.com"
                          className="input-field"
                          required
                        />
                      </div>
                      <div>
                        <label className="label-text">Subject</label>
                        <input
                          type="text"
                          value={form.subject}
                          onChange={(e) => setForm({ ...form, subject: e.target.value })}
                          placeholder="How can we help?"
                          className="input-field"
                          required
                          minLength={3}
                        />
                      </div>
                    </div>

                    <div>
                      <div className="mb-1.5 flex items-center justify-between">
                        <label className="label-text mb-0">Message</label>
                        <span className="font-mono text-[11px] font-semibold text-slate-400">
                          {form.message.length} / 2000
                        </span>
                      </div>
                      <textarea
                        rows={5}
                        maxLength={2000}
                        value={form.message}
                        onChange={(e) => setForm({ ...form, message: e.target.value })}
                        placeholder="Tell us what happened or how we can help..."
                        className="input-field"
                        required
                        minLength={10}
                      />
                      <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-brand-600 to-amber-400 transition-all duration-200"
                          style={{ width: `${Math.max(form.message.length ? 3 : 0, msgProgress)}%` }}
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={submitting}
                      className="btn-primary shine-on-hover w-full py-3 sm:w-auto sm:px-8"
                    >
                      <Send className="h-4 w-4" />
                      {submitting ? 'Sending Message...' : 'Send Message'}
                    </button>
                  </form>
                </>
              )}
            </div>
          </RevealOnScroll>

          <RevealOnScroll delay={100} className="space-y-6 lg:col-span-5">
            {/* Interactive Dehradun Hubs Fly-To Map */}
            <div className="card bg-white p-5 shadow-xl">
              <div className="mb-3 flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-slate-900">Our Dehradun Hubs</h3>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700">
                  <ShieldCheck className="h-3 w-3" /> Interactive Map
                </span>
              </div>

              <div className="mb-3 flex flex-wrap gap-1.5">
                {DEHRADUN_HUBS.map((hub) => (
                  <button
                    key={hub.name}
                    type="button"
                    onClick={() => setSelectedHub(hub)}
                    className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                      selectedHub.name === hub.name
                        ? 'bg-brand-700 text-white shadow-sm'
                        : 'bg-slate-100 text-slate-600 hover:bg-brand-50 hover:text-brand-800'
                    }`}
                  >
                    {hub.name}
                  </button>
                ))}
              </div>

              <InteractiveOfficeMap selectedHub={selectedHub} />
              <p className="mt-2.5 text-xs text-slate-500">
                Viewing: <strong className="text-slate-800">{selectedHub.name}</strong> —{' '}
                {selectedHub.note}
              </p>
            </div>

            {/* Searchable Interactive FAQ Accordion */}
            <div className="card bg-white p-5 shadow-xl">
              <h3 className="text-sm font-bold text-slate-900">Quick FAQs</h3>
              <div className="relative mt-3">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={faqQuery}
                  onChange={(e) => setFaqQuery(e.target.value)}
                  placeholder="Search refund, KYC, tracking..."
                  className="input-field py-2 pl-9 text-xs"
                />
              </div>
              <div className="mt-3 divide-y divide-slate-100">
                {filteredFaqs.length === 0 ? (
                  <p className="py-4 text-center text-xs text-slate-400">
                    No matching FAQ. Send us a message on the left!
                  </p>
                ) : (
                  filteredFaqs.map((faq, idx) => {
                    const open = openFaq === idx;
                    return (
                      <div key={faq.q} className="py-3 first:pt-1 last:pb-1">
                        <button
                          type="button"
                          onClick={() => setOpenFaq(open ? -1 : idx)}
                          className="flex w-full items-center justify-between gap-2 text-left text-xs font-bold text-slate-800 hover:text-brand-700"
                        >
                          <span>{faq.q}</span>
                          <ChevronDown
                            className={`h-4 w-4 shrink-0 text-slate-400 transition-transform duration-200 ${
                              open ? 'rotate-180 text-brand-700' : ''
                            }`}
                          />
                        </button>
                        {open && (
                          <p className="animate-fade-up mt-2 text-xs leading-relaxed text-slate-500">
                            {faq.a}
                          </p>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </RevealOnScroll>
        </div>
      </div>
    </div>
  );
}
