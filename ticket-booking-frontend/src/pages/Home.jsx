import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';

export default function Home() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function fetchEvents() {
      try {
        const { data } = await axios.get('http://localhost:5000/api/events');
        if (data.success) setEvents(data.data);
      } catch (err) {
        setError('Failed to load events. Ensure backend is running.');
      } finally {
        setLoading(false);
      }
    }
    fetchEvents();
  }, []);

  if (loading) {
    return (
      <div className="state-center">
        <div className="spinner" />
        <h2>Loading upcoming events…</h2>
      </div>
    );
  }

  if (error) {
    return (
      <div className="state-center">
        <div className="api-error"><span>⚠️</span> {error}</div>
      </div>
    );
  }

  return (
    <div>
      <div style={{ textAlign: 'center', marginBottom: 40, marginTop: 10 }}>
        <h2 style={{ fontSize: '2.5rem', fontWeight: 900, marginBottom: 12 }}>Upcoming Department Events</h2>
        <p style={{ color: 'var(--text-muted)' }}>Browse and book tickets for fests, seminars, and workshops.</p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 30 }}>
        {events.map(event => {
          const isSoldOut = event.availableTickets === 0;
          return (
            <div key={event.id} className="card" style={{ display: 'flex', flexDirection: 'column' }}>
              <div 
                style={{ 
                  height: 180, 
                  background: `url(${event.coverImage}) center/cover no-repeat`,
                  borderBottom: '1px solid var(--card-border)'
                }}
              />
              <div className="card-body" style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
                <div className="event-department" style={{ marginBottom: 8 }}>{event.department}</div>
                <h3 className="event-title" style={{ fontSize: '1.25rem', marginBottom: 12 }}>{event.name}</h3>
                
                <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: 20 }}>
                  <div style={{ marginBottom: 6 }}>📅 {new Date(event.date).toLocaleDateString('en-IN', { month: 'long', day: 'numeric', year: 'numeric'})}</div>
                  <div>📍 {event.venue}</div>
                </div>

                <div style={{ marginTop: 'auto', borderTop: '1px solid var(--card-border)', paddingTop: 20, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--accent-light)' }}>
                    {event.price === 0 ? 'FREE' : `₹${event.price}`}
                  </div>
                  <Link 
                    to={`/events/${event.id}`} 
                    className={`btn ${isSoldOut ? 'btn-secondary' : 'btn-primary'}`}
                    style={{ padding: '8px 18px', width: 'auto' }}
                  >
                    {isSoldOut ? 'Join Waitlist' : 'Book Tickets'}
                  </Link>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
