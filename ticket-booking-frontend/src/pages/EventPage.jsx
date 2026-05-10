import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import axios from 'axios';
import EventDetails from '../components/EventDetails';
import BookingForm from '../components/BookingForm';
import BookingConfirmation from '../components/BookingConfirmation';

export default function EventPage() {
  const { id } = useParams();
  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState('');
  const [confirmation, setConfirmation] = useState(null);

  useEffect(() => {
    async function fetchEvent() {
      setLoading(true);
      setFetchError('');
      try {
        const { data } = await axios.get(`http://localhost:5000/api/events/${id}`);
        if (data.success) setEvent(data.data);
      } catch {
        setFetchError('Unable to load event details. Ensure backend is running.');
      } finally {
        setLoading(false);
      }
    }
    fetchEvent();
  }, [id]);

  function handleBookingSuccess(booking) {
    setEvent(prev => ({
      ...prev,
      availableTickets: prev.availableTickets - booking.tickets,
    }));
    setConfirmation(booking);
    setTimeout(() => {
      document.getElementById('confirmation-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 100);
  }

  if (loading) return <div className="state-center"><div className="spinner" /><h2>Loading event data…</h2></div>;
  if (fetchError) return <div className="state-center"><div className="api-error"><span>⚠️</span> {fetchError}</div><Link to="/" className="btn btn-secondary" style={{width: 200}}>Back to Home</Link></div>;

  return (
    <div>
      <div style={{ marginBottom: 20 }}>
        <Link to="/" style={{ color: 'var(--accent-light)', textDecoration: 'none', fontWeight: 600 }}>← Back to All Events</Link>
      </div>

      <div className="main-content" style={{ padding: 0 }}>
        <EventDetails event={event} />
        <BookingForm event={event} onBookingSuccess={handleBookingSuccess} />

        {confirmation && (
          <div id="confirmation-section" style={{ gridColumn: '1 / -1' }}>
            <BookingConfirmation booking={confirmation} onClose={() => setConfirmation(null)} />
          </div>
        )}
      </div>
    </div>
  );
}
