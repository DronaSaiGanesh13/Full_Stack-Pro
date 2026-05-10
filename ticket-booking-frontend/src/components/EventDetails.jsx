import React from 'react';

// Determine ticket availability color class
function getAvailClass(available, total) {
  const pct = available / total;
  if (pct > 0.5) return 'high';
  if (pct > 0.2) return 'medium';
  return 'low';
}

function formatDate(dateStr) {
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-IN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
}

export default function EventDetails({ event }) {
  if (!event) return null;

  const availClass = getAvailClass(event.availableTickets, event.totalTickets);
  const fillPct = Math.round((event.availableTickets / event.totalTickets) * 100);

  return (
    <div className="card">
      <div className="card-header">
        <div className="card-header-row">
          <div className="section-icon icon-purple">🎟️</div>
          <div>
            <div className="section-title">Event Details</div>
            <div className="section-subtitle">Organised by {event.organizer}</div>
          </div>
        </div>
      </div>

      <div className="card-body">
        <div className="event-title">{event.name}</div>
        <div className="event-department">{event.department}</div>
        <div className="event-description">{event.description}</div>

        <div className="event-meta-grid">
          <div className="meta-item">
            <div className="meta-label">📅 Date</div>
            <div className="meta-value">{formatDate(event.date)}</div>
          </div>
          <div className="meta-item">
            <div className="meta-label">🕙 Time</div>
            <div className="meta-value">{event.time}</div>
          </div>
          <div className="meta-item venue-item">
            <div className="meta-label">📍 Venue</div>
            <div className="meta-value">{event.venue}</div>
          </div>
        </div>

        <div className="ticket-bar">
          <div className="ticket-price-block">
            <div className="label">Per Ticket</div>
            <div className="price">
              ₹{event.price.toLocaleString('en-IN')}
              <span>/ticket</span>
            </div>
            <div className="progress-bar-wrap" style={{ marginTop: 10, width: 180 }}>
              <div
                className={`progress-bar-fill fill-${availClass}`}
                style={{ width: `${fillPct}%` }}
              />
            </div>
          </div>
          <div className="ticket-availability">
            <div className={`avail-count ${availClass}`}>
              {event.availableTickets}
            </div>
            <div className="avail-label">
              of {event.totalTickets} Left
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
