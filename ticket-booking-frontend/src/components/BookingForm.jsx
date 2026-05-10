import React, { useState } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const INITIAL_FORM = { name: '', email: '', department: '', age: '', tickets: '' };

export default function BookingForm({ event, onBookingSuccess }) {
  const navigate = useNavigate();
  const [form, setForm] = useState(INITIAL_FORM);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [waitlistSuccess, setWaitlistSuccess] = useState(false);

  const isSoldOut = event && event.availableTickets === 0;

  function validate() {
    const newErrors = {};
    let valid = true;

    if (!form.name.trim()) { newErrors.name = 'Full name is required.'; valid = false; }
    if (!form.email.trim()) { newErrors.email = 'Email address is required.'; valid = false; }
    else if (!EMAIL_REGEX.test(form.email.trim())) { newErrors.email = 'Please enter a valid email address.'; valid = false; }
    if (!form.department.trim()) { newErrors.department = 'Department is required.'; valid = false; }

    const ageNum = Number(form.age);
    if (!form.age) { newErrors.age = 'Age is required.'; valid = false; }
    else if (!Number.isInteger(ageNum) || ageNum <= 0) { newErrors.age = 'Enter a valid age.'; valid = false; }

    const t = Number(form.tickets);
    if (!form.tickets) { newErrors.tickets = 'Number of tickets is required.'; valid = false; }
    else if (!Number.isInteger(t) || t <= 0) { newErrors.tickets = 'Enter a positive whole number.'; valid = false; }
    else if (!isSoldOut && event && t > event.availableTickets) { newErrors.tickets = `Only ${event.availableTickets} ticket(s) left.`; valid = false; }

    setErrors(newErrors);
    return valid;
  }

  function handleChange(e) {
    const { name, value } = e.target;
    setForm(prev => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors(prev => ({ ...prev, [name]: '', api: '' }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    
    // Auth Check First
    const userStr = localStorage.getItem('user');
    if (!userStr) {
      alert('You must be logged in to book tickets.');
      navigate('/login');
      return;
    }
    const user = JSON.parse(userStr);

    if (!validate()) return;
    setLoading(true);
    setErrors({});

    try {
      if (isSoldOut) {
        // Waitlist logic
        const { data } = await axios.post(`http://localhost:5000/api/waitlist`, {
          eventId: event.id,
          name: form.name.trim(),
          email: form.email.trim(),
          department: form.department.trim(),
          age: Number(form.age),
          requestedTickets: Number(form.tickets),
          mobileNumber: user.mobileNumber
        });
        if (data.success) {
          setWaitlistSuccess(true);
          setForm(INITIAL_FORM);
        }
      } else {
        // Normal booking with Razorpay
        const orderRes = await axios.post(`http://localhost:5000/api/payment/create-order`, {
          eventId: event.id,
          tickets: Number(form.tickets)
        });

        if (!orderRes.data.success) {
          throw new Error(orderRes.data.message || 'Failed to initialize payment.');
        }

        if (orderRes.data.isFree) {
          // Free event fast path
          const { data } = await axios.post(`http://localhost:5000/api/bookings`, {
            eventId: event.id,
            name: form.name.trim(),
            email: form.email.trim(),
            department: form.department.trim(),
            age: Number(form.age),
            tickets: Number(form.tickets),
            mobileNumber: user.mobileNumber
          });
          if (data.success) {
            onBookingSuccess(data.data);
            setForm(INITIAL_FORM);
            setLoading(false);
          }
        } else {
          // Open Razorpay Checkout
          const options = {
            key: 'rzp_test_SlkLSrAJmGvrNk',
            amount: orderRes.data.order.amount,
            currency: 'INR',
            name: 'EduTicket',
            description: event.name,
            order_id: orderRes.data.order.id,
            handler: async function (response) {
              try {
                const { data } = await axios.post(`http://localhost:5000/api/bookings`, {
                  eventId: event.id,
                  name: form.name.trim(),
                  email: form.email.trim(),
                  department: form.department.trim(),
                  age: Number(form.age),
                  tickets: Number(form.tickets),
                  mobileNumber: user.mobileNumber,
                  razorpay_payment_id: response.razorpay_payment_id,
                  razorpay_order_id: response.razorpay_order_id,
                  razorpay_signature: response.razorpay_signature
                });
                if (data.success) {
                  onBookingSuccess(data.data);
                  setForm(INITIAL_FORM);
                  setLoading(false);
                }
              } catch (verifyErr) {
                setErrors({ api: verifyErr.response?.data?.message || 'Payment verification failed on the server.' });
                setLoading(false);
              }
            },
            prefill: {
              name: form.name.trim(),
              email: form.email.trim(),
              contact: user.mobileNumber
            },
            theme: { color: '#3b82f6' },
            modal: {
              ondismiss: function() {
                setLoading(false);
              }
            }
          };
          
          const rzp = new window.Razorpay(options);
          rzp.on('payment.failed', function (response){
            setErrors({ api: response.error.description || 'Payment failed.' });
            setLoading(false);
          });
          rzp.open();
          return; // Skip the finally block loading reset since we are waiting for UI
        }
      }
    } catch (err) {
      if (err.response?.data?.errors) {
        setErrors(err.response.data.errors);
      } else {
        setErrors({
          api: err.response?.data?.message || err.message || 'Something went wrong. Please try again.',
        });
      }
      setLoading(false);
    }
  }

  if (waitlistSuccess) {
    return (
      <div className="card" style={{ padding: 40, textAlign: 'center' }}>
        <div style={{ fontSize: 40, marginBottom: 10 }}>📋</div>
        <h3 style={{ fontSize: '1.4rem', color: 'var(--accent-light)', marginBottom: 10 }}>You're on the Waitlist!</h3>
        <p style={{ color: 'var(--text-muted)' }}>We've recorded your entry. If tickets become available, the event organizers will reach out to you via email.</p>
        <button className="btn btn-secondary" style={{ marginTop: 20 }} onClick={() => setWaitlistSuccess(false)}>
          Back to Form
        </button>
      </div>
    );
  }

  return (
    <div className="card">
      <div className="card-header">
        <div className="card-header-row">
          <div className="section-icon icon-teal">{isSoldOut ? '⌛' : '📝'}</div>
          <div>
            <div className="section-title">{isSoldOut ? 'Join the Waitlist' : 'Book Your Tickets'}</div>
            <div className="section-subtitle">{isSoldOut ? 'This event is currently sold out.' : 'Fill in your details below'}</div>
          </div>
        </div>
      </div>

      <div className="card-body">
        {errors.api && (
          <div className="api-error" role="alert"><span>⚠️</span> {errors.api}</div>
        )}

        <form onSubmit={handleSubmit} noValidate>
          <div className="form-grid">
            <div className="form-group">
              <label className="form-label" htmlFor="name">👤 Full Name <span className="required">*</span></label>
              <input id="name" name="name" type="text" className={`form-control${errors.name ? ' error' : ''}`} placeholder="e.g. Arjun Sharma" value={form.name} onChange={handleChange} disabled={loading} />
              {errors.name && <span className="error-msg">⛔ {errors.name}</span>}
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="email">✉️ Email Address <span className="required">*</span></label>
              <input id="email" name="email" type="email" className={`form-control${errors.email ? ' error' : ''}`} placeholder="e.g. arjun@college.edu" value={form.email} onChange={handleChange} disabled={loading} />
              {errors.email && <span className="error-msg">⛔ {errors.email}</span>}
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="age">🎂 Age <span className="required">*</span></label>
              <input id="age" name="age" type="number" min="1" className={`form-control${errors.age ? ' error' : ''}`} placeholder="e.g. 20" value={form.age} onChange={handleChange} disabled={loading} />
              {errors.age && <span className="error-msg">⛔ {errors.age}</span>}
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="department">🏫 Department <span className="required">*</span></label>
              <select id="department" name="department" className={`form-control${errors.department ? ' error' : ''}`} value={form.department} onChange={handleChange} disabled={loading}>
                <option value="">-- Select your department --</option>
                <option value="Computer Science & Engineering">Computer Science &amp; Engineering</option>
                <option value="Information Technology">Information Technology</option>
                <option value="Electronics & Communication">Electronics &amp; Communication</option>
                <option value="Mechanical Engineering">Mechanical Engineering</option>
                <option value="MBA">MBA</option>
                <option value="Data Science & AI">Data Science &amp; AI</option>
                <option value="Faculty">Faculty</option>
                <option value="Other">Other</option>
              </select>
              {errors.department && <span className="error-msg">⛔ {errors.department}</span>}
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="tickets">🎫 Number of Tickets <span className="required">*</span></label>
              <input id="tickets" name="tickets" type="number" min="1" max={isSoldOut ? 10 : (event?.availableTickets || 1)} className={`form-control${errors.tickets ? ' error' : ''}`} placeholder="e.g. 2" value={form.tickets} onChange={handleChange} disabled={loading} />
              {!isSoldOut && event && !errors.tickets && form.tickets && Number(form.tickets) > 0 && (
                <span className="ticket-hint">💰 Total: ₹{(Number(form.tickets) * event.price).toLocaleString('en-IN')}</span>
              )}
              {errors.tickets && <span className="error-msg">⛔ {errors.tickets}</span>}
            </div>

            <div className="btn-row">
              <button type="submit" className="btn btn-primary" disabled={loading} style={isSoldOut ? { background: 'linear-gradient(135deg, var(--warning) 0%, #d97706 100%)', boxShadow: '0 4px 20px rgba(245, 158, 11, 0.35)' } : {}}>
                {loading ? 'Processing…' : (isSoldOut ? '⌛ Join Waitlist' : '✅ Confirm Booking')}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
