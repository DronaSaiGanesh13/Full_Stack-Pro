import { useState } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';

export default function LoginPage() {
  const [mobileNumber, setMobileNumber] = useState('');
  const [otp, setOtp] = useState('');
  const [step, setStep] = useState(1); // 1 = Mobile, 2 = OTP
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });
  const navigate = useNavigate();

  async function handleSendOTP(e) {
    e.preventDefault();
    setLoading(true);
    setMessage({ type: '', text: '' });
    
    try {
      const res = await axios.post('http://localhost:5000/api/auth/send-otp', { mobileNumber });
      if (res.data.success) {
        setStep(2);
        setMessage({ type: 'success', text: 'OTP sent! Check the backend console.' });
      }
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.message || 'Failed to send OTP.' });
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyOTP(e) {
    e.preventDefault();
    setLoading(true);
    setMessage({ type: '', text: '' });
    
    try {
      const res = await axios.post('http://localhost:5000/api/auth/verify-otp', { mobileNumber, otp });
      if (res.data.success) {
        // Save auth state
        localStorage.setItem('user', JSON.stringify(res.data.data));
        window.location.href = '/'; // Hard redirect to force state reload
      }
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.message || 'Invalid OTP.' });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="state-center" style={{ minHeight: '60vh' }}>
      <div className="card" style={{ padding: '40px', width: '100%', maxWidth: '400px' }}>
        <h2 style={{ fontSize: '1.5rem', marginBottom: '20px', textAlign: 'center' }}>
          📱 User Login
        </h2>
        
        {message.text && (
          <div className={message.type === 'error' ? 'api-error' : ''} style={message.type === 'success' ? { background: 'var(--success-bg)', color: 'var(--success)', padding: 14, borderRadius: 8, marginBottom: 16 } : {}}>
            {message.type === 'error' ? '⚠️ ' : '✅ '} {message.text}
          </div>
        )}

        {step === 1 ? (
          <form onSubmit={handleSendOTP} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div className="form-group">
              <label className="form-label">Mobile Number</label>
              <input 
                type="tel" 
                className="form-control" 
                value={mobileNumber} 
                onChange={(e) => setMobileNumber(e.target.value)} 
                placeholder="e.g. 9876543210" 
                required 
              />
            </div>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? 'Sending...' : 'Send OTP'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyOTP} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div className="form-group">
              <label className="form-label">Enter 6-digit OTP</label>
              <input 
                type="text" 
                className="form-control" 
                value={otp} 
                onChange={(e) => setOtp(e.target.value)} 
                placeholder="XXXXXX" 
                maxLength="6"
                required 
                style={{ letterSpacing: '4px', textAlign: 'center', fontSize: '1.2rem' }}
              />
            </div>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? 'Verifying...' : 'Verify OTP & Login'}
            </button>
            <button type="button" className="btn btn-secondary" onClick={() => setStep(1)} disabled={loading}>
              Back
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
