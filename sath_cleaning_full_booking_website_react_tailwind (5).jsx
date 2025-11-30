/*
Sath Cleaning Services — Full Booking Website (Single-file React App)

How to use:
1. This is a single-file React component (App.jsx). Drop it into a React + Tailwind project (e.g., create-react-app + Tailwind or Next.js).
2. Tailwind CSS must be configured in the project for styles to work.
3. This demo uses localStorage as the "backend" for bookings. It includes an Admin view (password protected) to review and manage bookings.
4. Replace the localStorage persistence with a real backend (Node/Express, Firebase, Supabase, or any REST API) for production.

Features included:
- Responsive layout (Hero, Services, Pricing)
- Booking / Get a Quote form (date + time slots + service type + address + contact)
- Calendar-style availability check (basic - checks booked slots in localStorage)
- Booking confirmation + email/WhatsApp quick link
- Admin view to list, filter, and cancel bookings (protected by a simple password)
- Basic validation

Notes about production improvements:
- Use server-side booking conflicts checks (atomic transactions)
- Use authentication for admin (JWT, OAuth)
- Integrate email (SendGrid/Mailgun) and SMS/WhatsApp (Twilio)
- Add payment integration (Stripe, PayPal) if you want paid bookings

--------------------------------------------------------------------------------
*/

import React, { useState, useEffect } from 'react';

// --- Utility helpers ---
const STORAGE_KEY = 'sath_bookings_v1';
const ADMIN_PASS = 'sath-admin-2025'; // change for production

function loadBookings() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
  } catch (e) {
    return [];
  }
}

function saveBookings(bookings) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(bookings));
}

function generateId() {
  return 'bk_' + Math.random().toString(36).slice(2, 9);
}

function friendlyDate(dateStr) {
  const d = new Date(dateStr);
  return d.toLocaleString();
}

// --- Time slot generator ---
const TIME_SLOTS = [
  '08:00', '09:00', '10:00', '11:00', '12:00',
  '13:00', '14:00', '15:00', '16:00', '17:00'
];

// --- Main App ---
export default function App() {
  const [bookings, setBookings] = useState(loadBookings());
  const [view, setView] = useState('home'); // home | booking | admin
  const [message, setMessage] = useState(null);

  useEffect(() => {
    saveBookings(bookings);
  }, [bookings]);

  function addBooking(data) {
    const id = generateId();
    const newBooking = { id, createdAt: new Date().toISOString(), status: 'pending', ...data };
    // optimistic add
    setBookings(prev => [newBooking, ...prev]);
    return newBooking;
  }

  function cancelBooking(id) {
    setBookings(prev => prev.map(b => b.id === id ? { ...b, status: 'cancelled' } : b));
  }

  function confirmBooking(id) {
    setBookings(prev => prev.map(b => b.id === id ? { ...b, status: 'confirmed' } : b));
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <Navbar onNavigate={setView} />
      <main className="max-w-6xl mx-auto px-6 py-12">
        {view === 'home' && (
          <>
            <Hero onGetQuote={() => setView('booking')} />
            <Services />
            <WhyChoose />
            <Testimonials />
          </>
        )}

        {view === 'booking' && (
          <BookingPage
            existingBookings={bookings}
            onSubmit={(form) => {
              const bk = addBooking(form);
              setMessage({ type: 'success', text: `Booking requested — ID ${bk.id}` });
              setView('home');
              // optionally navigate to confirmation or send email client-side
            }}
          />
        )}

        {view === 'admin' && (
          <AdminPage
            bookings={bookings}
            onCancel={cancelBooking}
            onConfirm={confirmBooking}
            onBack={() => setView('home')}
          />
        )}

        {message && (
          <div className={`mt-6 p-4 rounded ${message.type === 'success' ? 'bg-green-50 border border-green-200' : 'bg-red-50 border border-red-200'}`}>
            {message.text}
          </div>
        )}
      </main>

      <footer className="bg-white border-t py-6">
        <div className="max-w-6xl mx-auto px-6 text-center text-sm text-slate-600">
          © {new Date().getFullYear()} Sath Cleaning Services — Built with ❤️
        </div>
      </footer>
    </div>
  );
}

// --- Navbar ---
function Navbar({ onNavigate }) {
  return (
    <header className="bg-white shadow-sm">
      <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-md bg-gradient-to-br from-sky-600 to-teal-400 flex items-center justify-center text-white font-bold">SC</div>
          <div>
            <div className="font-semibold">Sath Cleaning Services</div>
            <div className="text-xs text-slate-500">Professional • Reliable • Eco-friendly</div>
          </div>
        </div>

        <nav className="flex items-center gap-4">
          <button onClick={() => onNavigate('home')} className="text-slate-700 hover:text-slate-900">Home</button>
          <button onClick={() => onNavigate('booking')} className="text-slate-700 hover:text-slate-900">Get a Quote</button>
          <button onClick={() => {
            const pass = prompt('Enter admin password');
            if (pass === ADMIN_PASS) onNavigate('admin'); else alert('Incorrect password');
          }} className="text-slate-700 hover:text-slate-900">Admin</button>
        </nav>
      </div>
    </header>
  );
}

// --- Hero ---
function Hero({ onGetQuote }) {
  return (
    <section className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
      <div>
        <h1 className="text-4xl md:text-5xl font-extrabold leading-tight">Professional Cleaning Services you can trust</h1>
        <p className="mt-4 text-slate-600">Fast, reliable, and eco-friendly cleaning for homes and businesses. Book online and get instant estimates.</p>

        <div className="mt-6 flex gap-3">
          <button onClick={onGetQuote} className="px-5 py-3 rounded-lg bg-sky-600 text-white font-semibold shadow">Get a Free Quote</button>
          <a className="px-5 py-3 rounded-lg border border-slate-200 text-slate-700" href="#services">Our Services</a>
        </div>

        <div className="mt-6 text-sm text-slate-500">Trusted by <strong>1200+</strong> customers</div>
      </div>

      <div className="bg-white rounded-xl p-6 shadow-md">
        <BookingMini onBooked={() => alert('Thanks! Your request was sent.')} />
      </div>
    </section>
  );
}

// --- Booking mini form (compact) ---
function BookingMini({ onBooked }) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [service, setService] = useState('Home Cleaning');
  const [date, setDate] = useState('');
  const [time, setTime] = useState(TIME_SLOTS[2]);

  function submit(e) {
    e.preventDefault();
    if (!name || !phone || !date) return alert('Please complete name, phone & date');
    const data = { name, phone, service, date, time, address: '', note: '' };
    const id = generateId();
    const booking = { id, status: 'pending', createdAt: new Date().toISOString(), ...data };
    const existing = loadBookings();
    existing.unshift(booking);
    saveBookings(existing);
    onBooked();
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      <div className="text-sm font-semibold">Quick Quote</div>
      <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Name" className="w-full border rounded px-3 py-2" />
      <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Phone or Email" className="w-full border rounded px-3 py-2" />
      <div className="flex gap-2">
        <input type="date" value={date} onChange={e => setDate(e.target.value)} className="flex-1 border rounded px-3 py-2" />
        <select value={time} onChange={e => setTime(e.target.value)} className="w-32 border rounded px-3 py-2">
          {TIME_SLOTS.map(s => <option key={s}>{s}</option>)}
        </select>
      </div>
      <div className="flex gap-2">
        <button type="submit" className="flex-1 bg-sky-600 text-white px-4 py-2 rounded">Request</button>
        <button type="button" onClick={() => window.open('https://wa.me/?text=' + encodeURIComponent('Hi, I would like a cleaning quote. Name: ' + name))} className="px-4 py-2 border rounded">WhatsApp</button>
      </div>
    </form>
  );
}

// --- Services ---
function Services() {
  const services = [
    { title: 'Home Cleaning', desc: '1/2/3 BHK, deep cleaning options' },
    { title: 'Office Cleaning', desc: 'Scheduled or one-off commercial cleaning' },
    { title: 'Deep Cleaning', desc: 'Carpet, sofa, sanitization' },
    { title: 'Move-In / Move-Out', desc: 'Full service for relocations' },
  ];

  return (
    <section id="services" className="mt-12">
      <h2 className="text-2xl font-bold">Our Services</h2>
      <div className="mt-6 grid grid-cols-1 md:grid-cols-4 gap-4">
        {services.map(s => (
          <div key={s.title} className="p-4 bg-white rounded shadow-sm">
            <div className="font-semibold">{s.title}</div>
            <div className="text-sm text-slate-500 mt-2">{s.desc}</div>
          </div>
        ))}
      </div>
    </section>
  );
}

function WhyChoose() {
  return (
    <section className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-6">
      <div className="bg-white p-6 rounded shadow-sm">
        <h3 className="font-semibold">Trusted Professionals</h3>
        <p className="text-sm text-slate-500 mt-2">Background checked cleaners, trained and insured.</p>
      </div>
      <div className="bg-white p-6 rounded shadow-sm">
        <h3 className="font-semibold">Eco-Friendly</h3>
        <p className="text-sm text-slate-500 mt-2">We use safe, biodegradable products.</p>
      </div>
      <div className="bg-white p-6 rounded shadow-sm">
        <h3 className="font-semibold">Satisfaction Guarantee</h3>
        <p className="text-sm text-slate-500 mt-2">Not happy? We’ll re-clean for free.</p>
      </div>
    </section>
  );
}

function Testimonials() {
  return (
    <section className="mt-12">
      <h2 className="text-2xl font-bold">What customers say</h2>
      <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4">
        <blockquote className="bg-white p-4 rounded shadow-sm">
          "Excellent, punctual and thorough. Highly recommended."
        </blockquote>
        <blockquote className="bg-white p-4 rounded shadow-sm">
          "Professional team and eco-friendly products."
        </blockquote>
        <blockquote className="bg-white p-4 rounded shadow-sm">
          "Booking was easy and affordable."
        </blockquote>
      </div>
    </section>
  );
}

// --- Booking Page (full) ---
function BookingPage({ existingBookings, onSubmit }) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [service, setService] = useState('Home Cleaning');
  const [address, setAddress] = useState('');
  const [date, setDate] = useState('');
  const [time, setTime] = useState(TIME_SLOTS[2]);
  const [note, setNote] = useState('');
  const [checking, setChecking] = useState(false);
  const [available, setAvailable] = useState(true);

  useEffect(() => {
    if (date && time) {
      setChecking(true);
      const occupied = existingBookings.some(b => b.date === date && b.time === time && b.status !== 'cancelled');
      setAvailable(!occupied);
      setChecking(false);
    }
  }, [date, time, existingBookings]);

  function submit(e) {
    e.preventDefault();
    if (!name || !phone || !date || !time) return alert('Please complete required fields');
    if (!available) return alert('Selected slot is not available, choose another time');

    const form = { name, phone: phone || email, email, service, address, date, time, note };
    onSubmit(form);
    // show quick links for user to contact/confirm
    const wa = `Hi, I booked ${service} on ${date} at ${time}. Name: ${name}. Phone: ${phone}`;
    window.open('https://wa.me/?text=' + encodeURIComponent(wa));
  }

  return (
    <div className="bg-white rounded-lg p-6 shadow">
      <h2 className="text-xl font-semibold">Get a Quote & Book</h2>
      <form onSubmit={submit} className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
        <input value={name} onChange={e => setName(e.target.value)} placeholder="Full name *" className="border rounded px-3 py-2" />
        <input value={phone} onChange={e => setPhone(e.target.value)} placeholder="Phone number *" className="border rounded px-3 py-2" />
        <input value={email} onChange={e => setEmail(e.target.value)} placeholder="Email" className="border rounded px-3 py-2" />
        <select value={service} onChange={e => setService(e.target.value)} className="border rounded px-3 py-2">
          <option>Home Cleaning</option>
          <option>Office Cleaning</option>
          <option>Deep Cleaning</option>
          <option>Sofa / Carpet Cleaning</option>
          <option>Move-In / Move-Out</option>
        </select>

        <input value={address} onChange={e => setAddress(e.target.value)} placeholder="Address" className="md:col-span-2 border rounded px-3 py-2" />

        <div>
          <label className="block text-sm text-slate-600">Select Date *</label>
          <input type="date" value={date} onChange={e => setDate(e.target.value)} className="border rounded px-3 py-2 w-full mt-1" />
        </div>

        <div>
          <label className="block text-sm text-slate-600">Time slot *</label>
          <select value={time} onChange={e => setTime(e.target.value)} className="border rounded px-3 py-2 w-full mt-1">
            {TIME_SLOTS.map(s => <option key={s}>{s}</option>)}
          </select>
        </div>

        <textarea value={note} onChange={e => setNote(e.target.value)} placeholder="Additional notes" className="md:col-span-2 border rounded px-3 py-2 h-24" />

        <div className="md:col-span-2 flex items-center gap-3">
          <button type="submit" className={`px-4 py-2 rounded font-semibold ${available ? 'bg-sky-600 text-white' : 'bg-slate-300 text-slate-600'}`}>Request Quote & Book</button>
          <button type="button" onClick={() => {
            const subject = `Quote request: ${service}`;
            const body = `Name: ${name}%0AService: ${service}%0ADate: ${date} ${time}%0APhone: ${phone}%0AEmail: ${email}%0AAddress: ${address}%0ANotes: ${note}`;
            window.open(`mailto:hello@sathcleaning.com?subject=${encodeURIComponent(subject)}&body=${body}`);
          }} className="px-4 py-2 border rounded">Email Request</button>
          <div className="text-sm text-slate-500">{checking ? 'Checking availability...' : (available ? 'Slot available' : 'Slot taken')}</div>
        </div>
      </form>

      <div className="mt-6 text-sm text-slate-500">Need urgent help? <a href="tel:+123456789" className="text-sky-600">Call us</a></div>
    </div>
  );
}

// --- Admin page ---
function AdminPage({ bookings, onCancel, onConfirm, onBack }) {
  const [filter, setFilter] = useState('all');

  const list = bookings.filter(b => filter === 'all' ? true : b.status === filter);

  return (
    <div className="bg-white rounded-lg p-6 shadow">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold">Admin — Bookings</h2>
        <div>
          <button onClick={onBack} className="px-3 py-2 border rounded">Back</button>
        </div>
      </div>

      <div className="mt-4 flex items-center gap-3">
        <select value={filter} onChange={e => setFilter(e.target.value)} className="border rounded px-3 py-2">
          <option value="all">All</option>
          <option value="pending">Pending</option>
          <option value="confirmed">Confirmed</option>
          <option value="cancelled">Cancelled</option>
        </select>
        <div className="text-sm text-slate-500">Total: {list.length}</div>
      </div>

      <div className="mt-4 space-y-3">
        {list.length === 0 && <div className="text-slate-500">No bookings found.</div>}
        {list.map(b => (
          <div key={b.id} className="border rounded p-3 flex flex-col md:flex-row md:items-center md:justify-between">
            <div>
              <div className="font-semibold">{b.name} — <span className="text-slate-500 text-sm">{b.service}</span></div>
              <div className="text-sm text-slate-500">{b.date} @ {b.time} • {b.address || 'No address'}</div>
              <div className="text-xs text-slate-400 mt-1">ID: {b.id} • created {new Date(b.createdAt).toLocaleString()}</div>
            </div>
            <div className="mt-3 md:mt-0 flex gap-2 items-center">
              <div className={`px-2 py-1 rounded text-sm ${b.status === 'confirmed' ? 'bg-green-100 text-green-800' : b.status === 'cancelled' ? 'bg-red-100 text-red-800' : 'bg-yellow-50 text-yellow-800'}`}>{b.status}</div>
              {b.status !== 'confirmed' && b.status !== 'cancelled' && (
                <button onClick={() => onConfirm(b.id)} className="px-3 py-1 bg-green-600 text-white rounded">Confirm</button>
              )}
              {b.status !== 'cancelled' && (
                <button onClick={() => onCancel(b.id)} className="px-3 py-1 border rounded">Cancel</button>
              )}
              <a className="px-3 py-1 border rounded" href={`mailto:${b.email || 'customer@example.com'}?subject=${encodeURIComponent('Regarding your booking ' + b.id)}&body=${encodeURIComponent('Hello ' + b.name)}`}>Email</a>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* End of file */
