import { useState, useEffect } from 'react';
import { supabase } from '../supabaseClient';
import { useNavigate } from 'react-router-dom';
import { getApiUrl } from '../config'; // <--- IMPORT

interface LoginModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function LoginModal({ isOpen, onClose }: LoginModalProps) {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [step, setStep] = useState<'email' | 'otp'>('email');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [timer, setTimer] = useState(0);

  useEffect(() => {
    let interval: any;
    if (timer > 0) {
      interval = setInterval(() => setTimer((prev) => prev - 1), 1000);
    }
    return () => clearInterval(interval);
  }, [timer]);

  useEffect(() => {
    if (isOpen) {
      setErrorMsg('');
      setSuccessMsg('');
      setStep('email');
      setOtp('');
    }
  }, [isOpen]);

  const sendOtpLogic = async (isResend = false) => {
    setLoading(true);
    setErrorMsg('');
    setSuccessMsg('');
    
    try {
      if (!isResend) {
        // --- FIX: USE HELPER ---
        const checkRes = await fetch(getApiUrl('/check-user'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email })
        });
        const checkData = await checkRes.json();
        if (!checkRes.ok || !checkData.exists) throw new Error(checkData.message || "No purchase history found.");
      }
      
      const { error } = await supabase.auth.signInWithOtp({ email, options: { shouldCreateUser: false } });
      if (error) throw error;
      return true;

    } catch (err: any) {
      const message = err.message || "Unknown error";
      if (message.includes("security purposes")) {
        const waitTimeMatch = message.match(/after (\d+) seconds/);
        const waitTime = waitTimeMatch ? parseInt(waitTimeMatch[1], 10) : 60;
        setTimer(waitTime);
        setErrorMsg(`Please wait ${waitTime}s before resending.`);
      } else setErrorMsg(message);
      return false;
    } finally { setLoading(false); }
  };

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    const success = await sendOtpLogic(false);
    if (success) { setStep('otp'); setTimer(60); }
  };

  const handleResend = async () => {
    if (timer > 0 || loading) return;
    const success = await sendOtpLogic(true);
    if (success) { setTimer(60); setSuccessMsg("New code sent!"); setTimeout(() => setSuccessMsg(''), 3000); }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg('');
    try {
      const { error } = await supabase.auth.verifyOtp({ email, token: otp, type: 'email' });
      if (error) throw error;
      onClose();
      navigate('/dashboard');
    } catch (err: any) { setErrorMsg("Invalid Code."); } finally { setLoading(false); }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden relative">
        <button onClick={onClose} className="absolute top-4 right-4 p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-full transition-colors z-10">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
        </button>
        <div className="p-8">
          <div className="text-center mb-8">
            <div className="w-14 h-14 bg-brand-cream text-brand-primary rounded-full flex items-center justify-center mx-auto mb-4 text-2xl shadow-sm">{step === 'email' ? '🔑' : '🛡️'}</div>
            <h2 className="text-2xl font-bold text-gray-900 tracking-tight font-serif">{step === 'email' ? 'Welcome Back' : 'Verify It\'s You'}</h2>
            <p className="text-gray-500 text-sm mt-2 px-6">{step === 'email' ? 'Enter the email you used for your photos.' : `Enter the 6-digit code sent to ${email}`}</p>
          </div>
          {errorMsg && <div className="mb-6 p-3 bg-red-50 border border-red-100 text-red-600 text-sm rounded-lg font-medium text-center animate-in slide-in-from-top-2">{errorMsg}</div>}
          {successMsg && <div className="mb-6 p-3 bg-green-50 border border-green-100 text-green-600 text-sm rounded-lg font-medium text-center animate-in slide-in-from-top-2">{successMsg}</div>}

          {step === 'email' ? (
            <form onSubmit={handleSendOtp} className="space-y-5">
              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-2 ml-1">Email Address</label>
                <input type="email" required autoFocus value={email} onChange={(e) => setEmail(e.target.value)} placeholder="parent@gmail.com" className="w-full px-4 py-3.5 rounded-xl border-2 border-gray-200 focus:border-brand-primary focus:ring-4 focus:ring-brand-primary/10 outline-none transition-all text-lg" />
              </div>
              <button type="submit" disabled={loading} className="w-full bg-gradient-to-r from-brand-primary to-rose-600 hover:from-rose-600 hover:to-rose-700 text-white font-bold py-4 rounded-xl shadow-lg shadow-rose-200 transition-all transform active:scale-[0.98] flex justify-center items-center">
                {loading ? <span>Checking...</span> : "Send Login Code"}
              </button>
            </form>
          ) : (
            <form onSubmit={handleVerifyOtp} className="space-y-6">
              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-2">One-Time Password</label>
                <input type="text" required maxLength={6} value={otp} onChange={(e) => setOtp(e.target.value)} placeholder="123456" className="w-full px-4 py-3 rounded-xl border-2 border-gray-200 focus:border-brand-primary focus:ring-4 focus:ring-brand-primary/10 outline-none transition-all text-center text-3xl tracking-widest font-bold text-gray-900" />
              </div>
              <button type="submit" disabled={loading} className="w-full bg-gradient-to-r from-brand-primary to-rose-600 hover:from-rose-600 hover:to-rose-700 text-white font-bold py-4 rounded-xl shadow-lg shadow-rose-200 transition-all transform active:scale-[0.98] flex justify-center items-center">
                {loading ? <span>Verifying...</span> : "Login Now"}
              </button>
              <div className="flex justify-between items-center text-sm pt-2">
                <button type="button" onClick={() => { setStep('email'); setOtp(''); }} className="text-gray-400 hover:text-gray-600 transition-colors">← Wrong email?</button>
                <button type="button" onClick={handleResend} disabled={timer > 0 || loading} className={`font-semibold transition-colors ${timer > 0 || loading ? 'text-gray-300 cursor-not-allowed' : 'text-brand-primary hover:text-rose-700'}`}>{loading && timer === 0 ? "Sending..." : timer > 0 ? `Resend in ${timer}s` : "Resend Code"}</button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}