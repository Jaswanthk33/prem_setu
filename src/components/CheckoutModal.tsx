import { useState } from 'react';
// --- FIX: Import INCLUDED_COUNT ---
import { calculatePricing, formatCurrency, INCLUDED_COUNT } from '../utils/pricing'; 

interface CheckoutModalProps {
  isOpen: boolean;
  onClose: () => void;
  onProceed: (email: string, billingDetails: any) => void;
  photoCount: number;
  initialEmail?: string;
}

export default function CheckoutModal({ isOpen, onClose, onProceed, photoCount, initialEmail }: CheckoutModalProps) {
  const [email, setEmail] = useState(initialEmail || '');
  
  const [billing, setBilling] = useState({
    name: '',
    address: '',
    city: '',
    state: '',
    pincode: '',
    gstin: ''
  });

  // Math
  const pricing = calculatePricing(photoCount);

  if (!isOpen) return null;

  const handleNext = () => {
    if (!email.includes('@')) return alert("Please enter a valid email.");
    if (!billing.name || !billing.address || !billing.pincode || !billing.state) {
      return alert("Please fill in all address fields for the invoice.");
    }
    // If valid, trigger payment
    onProceed(email, billing);
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-end md:items-center justify-center bg-stone-900/60 backdrop-blur-sm p-0 md:p-4 animate-in fade-in duration-200">
      <div className="bg-white rounded-t-[2rem] md:rounded-3xl shadow-2xl w-full max-w-lg overflow-hidden flex flex-col max-h-[90vh] animate-in slide-in-from-bottom-10 md:zoom-in-95 duration-300">
        
        {/* HEADER */}
        <div className="bg-brand-cream p-6 border-b border-rose-100 flex justify-between items-start">
          <div>
            <h2 className="font-serif text-2xl font-bold text-stone-900">Invoice Details</h2>
            <p className="text-stone-500 text-sm mt-1 font-medium">Secure checkout & tax invoice</p>
          </div>
          <button onClick={onClose} className="text-stone-400 hover:text-stone-600 p-2 bg-white rounded-full shadow-sm transition-colors">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>

        {/* SCROLLABLE CONTENT */}
        <div className="p-6 overflow-y-auto">
          
          {/* SECTION 1: CONTACT */}
          <div className="mb-6">
            <label className="block text-xs font-bold text-stone-400 uppercase tracking-wide mb-2 ml-1">Contact Email</label>
            <input 
              type="email" 
              value={email} 
              onChange={(e) => setEmail(e.target.value)} 
              disabled={!!initialEmail} // If logged in, lock email
              placeholder="parent@gmail.com"
              className="w-full px-4 py-3.5 rounded-xl border-2 border-stone-200 bg-stone-50 focus:bg-white focus:border-brand-primary focus:ring-4 focus:ring-rose-100 outline-none transition-all text-stone-900"
            />
          </div>

          {/* SECTION 2: BILLING ADDRESS */}
          <div className="mb-8">
             <label className="block text-xs font-bold text-stone-400 uppercase tracking-wide mb-3 ml-1">Billing Address (For GST)</label>
             <div className="space-y-3">
                <input 
                  placeholder="Full Name" 
                  value={billing.name}
                  onChange={(e) => setBilling({...billing, name: e.target.value})}
                  className="w-full px-4 py-3 rounded-xl border-2 border-stone-200 focus:border-brand-primary focus:ring-4 focus:ring-rose-100 outline-none transition-all"
                />
                <input 
                  placeholder="Street Address" 
                  value={billing.address}
                  onChange={(e) => setBilling({...billing, address: e.target.value})}
                  className="w-full px-4 py-3 rounded-xl border-2 border-stone-200 focus:border-brand-primary focus:ring-4 focus:ring-rose-100 outline-none transition-all"
                />
                <div className="grid grid-cols-2 gap-3">
                   <input 
                    placeholder="City" 
                    value={billing.city}
                    onChange={(e) => setBilling({...billing, city: e.target.value})}
                    className="w-full px-4 py-3 rounded-xl border-2 border-stone-200 focus:border-brand-primary focus:ring-4 focus:ring-rose-100 outline-none transition-all"
                  />
                   <input 
                    placeholder="Pincode" 
                    value={billing.pincode}
                    onChange={(e) => setBilling({...billing, pincode: e.target.value})}
                    className="w-full px-4 py-3 rounded-xl border-2 border-stone-200 focus:border-brand-primary focus:ring-4 focus:ring-rose-100 outline-none transition-all"
                  />
                </div>
                <input 
                  placeholder="State" 
                  value={billing.state}
                  onChange={(e) => setBilling({...billing, state: e.target.value})}
                  className="w-full px-4 py-3 rounded-xl border-2 border-stone-200 focus:border-brand-primary focus:ring-4 focus:ring-rose-100 outline-none transition-all"
                />
                <input 
                  placeholder="GSTIN (Optional)" 
                  value={billing.gstin}
                  onChange={(e) => setBilling({...billing, gstin: e.target.value})}
                  className="w-full px-4 py-3 rounded-xl border-2 border-stone-200 focus:border-brand-primary focus:ring-4 focus:ring-rose-100 outline-none transition-all"
                />
             </div>
          </div>

          {/* SECTION 3: PRICE BREAKDOWN */}
          <div className="bg-stone-50 rounded-2xl p-6 border border-stone-100">
             <div className="flex justify-between mb-2 text-sm text-stone-600 font-medium">
                <span>Base Package ({INCLUDED_COUNT} Photos)</span>
                <span>{formatCurrency(422.88)}</span> 
             </div>
             {pricing.extraCount > 0 && (
               <div className="flex justify-between mb-2 text-sm text-stone-600 font-medium">
                  <span>Extra {pricing.extraCount} Photos</span>
                  <span>{formatCurrency(pricing.net - 422.88)}</span>
               </div>
             )}
             <div className="flex justify-between mb-4 text-sm text-stone-500">
                <span>GST (18%)</span>
                <span>{formatCurrency(pricing.tax)}</span>
             </div>
             <div className="flex justify-between pt-4 border-t border-stone-200">
                <span className="font-serif font-bold text-stone-900 text-lg">Total Payable</span>
                <span className="font-bold text-brand-primary text-xl">{formatCurrency(pricing.total)}</span>
             </div>
             <p className="text-[10px] text-stone-400 mt-3 text-center uppercase tracking-wider font-bold">100% Secure Payment via Razorpay</p>
          </div>

        </div>

        {/* FOOTER ACTION */}
        <div className="p-6 border-t border-stone-100 bg-white">
           <button 
             onClick={handleNext}
             className="w-full bg-gradient-to-r from-brand-primary to-rose-600 hover:from-rose-600 hover:to-rose-700 text-white text-lg font-bold py-4 rounded-xl shadow-lg shadow-rose-200 transition-all transform active:scale-[0.98] flex justify-center items-center space-x-2"
           >
             <span>Proceed to Payment</span>
             <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" /></svg>
           </button>
        </div>

      </div>
    </div>
  );
}