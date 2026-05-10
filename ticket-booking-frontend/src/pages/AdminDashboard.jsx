import { useState, useEffect } from 'react';
import axios from 'axios';
import { Link } from 'react-router-dom';

const INITIAL_EVENT_FORM = {
  name: '', department: '', date: '', time: '', venue: '', price: '', totalTickets: '', description: '', organizer: '', coverImage: ''
};

export default function AdminDashboard() {
  const [data, setData] = useState([]);
  const [waitlist, setWaitlist] = useState([]);
  const [loading, setLoading] = useState(true);
  const [auth, setAuth] = useState(false);
  const [pwd, setPwd] = useState('');
  
  // New Event State
  const [showAddEvent, setShowAddEvent] = useState(false);
  const [eventForm, setEventForm] = useState(INITIAL_EVENT_FORM);
  const [eventLoading, setEventLoading] = useState(false);
  const [eventMessage, setEventMessage] = useState({ type: '', text: '' });

  useEffect(() => {
    if (!auth) return;
    async function fetchData() {
      try {
        const [bkRes, wlRes] = await Promise.all([
          axios.get('http://localhost:5000/api/admin/bookings'),
          axios.get('http://localhost:5000/api/admin/waitlist')
        ]);
        setData(bkRes.data.data);
        setWaitlist(wlRes.data.data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, [auth]);

  function handleExportCsv(targetData, filename) {
    if (!targetData.length) return alert('No data to export');
    const headers = Object.keys(targetData[0]).join(',');
    const rows = targetData.map(obj => Object.values(obj).map(val => `"${val}"`).join(','));
    const csvContext = [headers, ...rows].join('\n');
    
    const blob = new Blob([csvContext], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${filename}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  }

  async function handleAddEvent(e) {
    e.preventDefault();
    setEventLoading(true);
    setEventMessage({ type: '', text: '' });

    try {
      const res = await axios.post('http://localhost:5000/api/events', eventForm);
      if (res.data.success) {
        setEventMessage({ type: 'success', text: `Event '${res.data.data.name}' published successfully!` });
        setEventForm(INITIAL_EVENT_FORM);
        setTimeout(() => setShowAddEvent(false), 2000); // Auto close after 2s
      }
    } catch (err) {
      setEventMessage({ 
        type: 'error', 
        text: err.response?.data?.message || 'Failed to create event. Please verify your inputs.' 
      });
    } finally {
      setEventLoading(false);
    }
  }

  if (!auth) {
    return (
      <div className="state-center">
        <h2>🔒 Admin Login</h2>
        <input 
          type="password" 
          value={pwd} 
          onChange={(e) => setPwd(e.target.value)} 
          className="form-control" 
          placeholder="Enter Passcode (hint: admin123)"
          style={{ width: 250, textAlign: 'center' }}
        />
        <button 
          className="btn btn-primary" 
          onClick={() => { if(pwd === 'admin123') setAuth(true); else alert('Wrong!'); }}
          style={{ width: 250 }}
        >
          Access Dashboard
        </button>
      </div>
    );
  }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 30 }}>
        <h2 style={{ fontSize: '2rem', fontWeight: 800 }}>Admin Dashboard</h2>
        <Link to="/" style={{ color: 'var(--text-muted)', textDecoration: 'none' }}>Back to Home</Link>
      </div>

      {/* Control Panel */}
      <div style={{ marginBottom: 30, display: 'flex', gap: 16 }}>
        <button 
          className="btn btn-primary" 
          style={{ width: 'auto', padding: '10px 24px' }}
          onClick={() => setShowAddEvent(!showAddEvent)}
        >
          {showAddEvent ? '✖ Close Event Builder' : '➕ Create New Event'}
        </button>
      </div>

      {/* Add Event Form Section */}
      {showAddEvent && (
        <div className="card" style={{ padding: 30, marginBottom: 40, border: '1px solid var(--accent)' }}>
          <h3 style={{ fontSize: '1.4rem', marginBottom: 20 }}>Create a New Department Event</h3>
          
          {eventMessage.text && (
            <div className={eventMessage.type === 'error' ? 'api-error' : ''} style={eventMessage.type === 'success' ? { background: 'var(--success-bg)', color: 'var(--success)', padding: 14, borderRadius: 8, marginBottom: 16 } : {}}>
              {eventMessage.type === 'error' ? '⚠️ ' : '✅ '} {eventMessage.text}
            </div>
          )}

          <form onSubmit={handleAddEvent}>
            <div className="form-grid" style={{ gridTemplateColumns: '1fr 1fr', display: 'grid', gap: 20 }}>
              
              <div className="form-group">
                <label className="form-label">Event Name *</label>
                <input required type="text" className="form-control" value={eventForm.name} onChange={e => setEventForm({...eventForm, name: e.target.value})} placeholder="e.g. Cyber Security Summit" />
              </div>
              
              <div className="form-group">
                <label className="form-label">Department</label>
                <input type="text" className="form-control" value={eventForm.department} onChange={e => setEventForm({...eventForm, department: e.target.value})} placeholder="e.g. IT Department" />
              </div>

              <div className="form-group">
                <label className="form-label">Date (YYYY-MM-DD) *</label>
                <input required type="date" className="form-control" value={eventForm.date} onChange={e => setEventForm({...eventForm, date: e.target.value})} />
              </div>

              <div className="form-group">
                <label className="form-label">Time</label>
                <input type="text" className="form-control" value={eventForm.time} onChange={e => setEventForm({...eventForm, time: e.target.value})} placeholder="e.g. 10:00 AM" />
              </div>

              <div className="form-group">
                <label className="form-label">Venue</label>
                <input type="text" className="form-control" value={eventForm.venue} onChange={e => setEventForm({...eventForm, venue: e.target.value})} placeholder="e.g. Main Auditorium" />
              </div>
              
              <div className="form-group">
                <label className="form-label">Organizer</label>
                <input type="text" className="form-control" value={eventForm.organizer} onChange={e => setEventForm({...eventForm, organizer: e.target.value})} placeholder="e.g. IT Student Council" />
              </div>

              <div className="form-group">
                <label className="form-label">Price / Ticket (₹) *</label>
                <input required type="number" min="0" className="form-control" value={eventForm.price} onChange={e => setEventForm({...eventForm, price: e.target.value})} placeholder="e.g. 100 (0 for free)" />
              </div>

              <div className="form-group">
                <label className="form-label">Total Ticket Capacity *</label>
                <input required type="number" min="1" className="form-control" value={eventForm.totalTickets} onChange={e => setEventForm({...eventForm, totalTickets: e.target.value})} placeholder="e.g. 250" />
              </div>

              <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                <label className="form-label">Description</label>
                <textarea className="form-control" rows="3" value={eventForm.description} onChange={e => setEventForm({...eventForm, description: e.target.value})} placeholder="Brief event description..."></textarea>
              </div>

              <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                <label className="form-label">Cover Image URL (Optional)</label>
                <input type="url" className="form-control" value={eventForm.coverImage} onChange={e => setEventForm({...eventForm, coverImage: e.target.value})} placeholder="https://images.unsplash.com/photo-xxx" />
              </div>

              <div className="form-group" style={{ gridColumn: '1 / -1', marginTop: 10 }}>
                <button type="submit" className="btn btn-primary" disabled={eventLoading}>
                  {eventLoading ? 'Publishing...' : '🚀 Publish Event'}
                </button>
              </div>

            </div>
          </form>
        </div>
      )}

      {/* Existing Bookings Table */}
      <div className="card" style={{ padding: 30, marginBottom: 40 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 20 }}>
          <h3 style={{ fontSize: '1.2rem' }}>Confirmed Bookings ({data.length})</h3>
          <button className="btn btn-secondary" style={{ width: 'auto', padding: '8px 16px' }} onClick={() => handleExportCsv(data, 'bookings')}>
            📥 Export CSV
          </button>
        </div>
        
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', textAlign: 'left', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--card-border)', color: 'var(--text-muted)' }}>
                <th style={{ padding: 12 }}>Name</th>
                <th style={{ padding: 12 }}>Email</th>
                <th style={{ padding: 12 }}>Event</th>
                <th style={{ padding: 12 }}>Tickets</th>
                <th style={{ padding: 12 }}>Revenue</th>
              </tr>
            </thead>
            <tbody>
              {data.map(b => (
                <tr key={b.id} style={{ borderBottom: '1px solid var(--card-border)' }}>
                  <td style={{ padding: 12, fontWeight: 600 }}>{b.name}</td>
                  <td style={{ padding: 12 }}>{b.email}</td>
                  <td style={{ padding: 12 }}>{b.eventName}</td>
                  <td style={{ padding: 12 }}>{b.tickets}</td>
                  <td style={{ padding: 12, color: 'var(--success)' }}>₹{b.totalAmount}</td>
                </tr>
              ))}
              {!data.length && <tr><td colSpan="5" style={{ padding: 20, textAlign: 'center' }}>No bookings found</td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      {/* Existing Waitlist Table */}
      <div className="card" style={{ padding: 30 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 20 }}>
          <h3 style={{ fontSize: '1.2rem', color: 'var(--warning)' }}>Waitlist ({waitlist.length})</h3>
          <button className="btn btn-secondary" style={{ width: 'auto', padding: '8px 16px' }} onClick={() => handleExportCsv(waitlist, 'waitlist')}>
            📥 Export CSV
          </button>
        </div>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', textAlign: 'left', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--card-border)', color: 'var(--text-muted)' }}>
                <th style={{ padding: 12 }}>Name</th>
                <th style={{ padding: 12 }}>Email</th>
                <th style={{ padding: 12 }}>Event</th>
                <th style={{ padding: 12 }}>Wanted Tix</th>
              </tr>
            </thead>
            <tbody>
              {waitlist.map(w => (
                <tr key={w.id} style={{ borderBottom: '1px solid var(--card-border)' }}>
                  <td style={{ padding: 12, fontWeight: 600 }}>{w.name}</td>
                  <td style={{ padding: 12 }}>{w.email}</td>
                  <td style={{ padding: 12 }}>{w.eventName}</td>
                  <td style={{ padding: 12 }}>{w.requestedTickets}</td>
                </tr>
              ))}
              {!waitlist.length && <tr><td colSpan="4" style={{ padding: 20, textAlign: 'center' }}>No users on waitlist</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
