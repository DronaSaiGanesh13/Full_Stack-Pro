import React from 'react';

function formatDate(dateStr) {
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-IN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
}

export default function BookingConfirmation({ booking, onClose }) {
  if (!booking) return null;

  return (
    <div className="confirmation-wrapper">
      <div className="confirmation-card">

        {/* Header */}
        <div className="confirmation-header">
          <div className="success-icon">🎉</div>
          <div>
            <h2>Booking Confirmed!</h2>
            <p>Your tickets have been reserved successfully. See you at the event!</p>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 40, flexWrap: 'wrap' }}>
          {/* Summary Grid */}
          <div className="booking-summary-grid" style={{ flex: 1, minWidth: 300 }}>
            <div className="summary-item">
              <div className="summary-label">👤 Attendee</div>
              <div className="summary-value">{booking.name}</div>
            </div>
            <div className="summary-item">
              <div className="summary-label">🎟️ Event</div>
              <div className="summary-value" style={{ fontSize: '0.84rem' }}>{booking.eventName}</div>
            </div>
            <div className="summary-item">
              <div className="summary-label">📅 Date</div>
              <div className="summary-value" style={{ fontSize: '0.84rem' }}>
                {formatDate(booking.eventDate)} • {booking.eventTime}
              </div>
            </div>
            <div className="summary-item">
              <div className="summary-label">🎫 Tickets</div>
              <div className="summary-value">{booking.tickets}</div>
            </div>
            <div className="summary-item" style={{ gridColumn: '1 / -1' }}>
              <div className="summary-label">💰 Amount Paid</div>
              <div className="summary-value highlight">
                ₹{booking.totalAmount.toLocaleString('en-IN')}
              </div>
            </div>
          </div>

          {/* QR Code Section */}
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', background: '#fff', padding: 20, borderRadius: 16 }}>
            <img src={booking.qrCode} alt="Ticket QR Code" style={{ width: 160, height: 160 }} />
            <span style={{ color: '#000', fontSize: '0.8rem', fontWeight: 600, marginTop: 10 }}>Scan at Venue</span>
          </div>
        </div>

        {/* Booking ID & close */}
        <div className="confirmation-id">
          Booking ID: <strong>{booking.id}</strong>
          <div style={{ marginTop: 14 }}>
            <button
              id="close-confirmation-btn"
              className="btn btn-secondary"
              style={{ display: 'inline-flex', width: 'auto', padding: '10px 28px' }}
              onClick={onClose}
            >
              ✕ Close
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}
