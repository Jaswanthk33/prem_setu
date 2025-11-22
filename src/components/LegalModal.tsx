interface LegalModalProps {
  type: 'privacy' | 'terms' | null;
  onClose: () => void;
}

export default function LegalModal({ type, onClose }: LegalModalProps) {
  if (!type) return null;
  const title = type === 'privacy' ? "Privacy Policy" : "Terms of Service";

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[80vh] flex flex-col relative">
        <div className="flex justify-between items-center p-6 border-b border-gray-100">
          <h2 className="text-xl font-bold text-gray-900">{title}</h2>
          <button onClick={onClose} className="p-2 text-gray-400 hover:bg-gray-100 rounded-full"><svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg></button>
        </div>
        <div className="p-6 overflow-y-auto text-gray-600 leading-relaxed text-sm space-y-4">
          {type === 'privacy' ? (
            <>
              <p><strong>1. Data Collection:</strong> We only collect your email and the photos you upload.</p>
              <p><strong>2. Data Deletion (The 24h Rule):</strong> Your original source photos are permanently deleted from our servers within 24 hours of processing. We do not train public AI models on your data.</p>
              <p><strong>3. Third Parties:</strong> We use Replicate (AI), Supabase (Storage), and Razorpay (Payments). They are compliant with standard security protocols.</p>
            </>
          ) : (
            <>
              <p><strong>1. Service:</strong> Baby Memory Magic provides AI-generated images for entertainment purposes.</p>
              <p><strong>2. Refunds:</strong> Due to the high cost of GPU computing, refunds are only issued if the AI fails to generate images entirely.</p>
              <p><strong>3. Ownership:</strong> You own the commercial rights to the images you purchase.</p>
            </>
          )}
        </div>
        <div className="p-4 border-t border-gray-100 bg-gray-50 rounded-b-2xl text-right">
          <button onClick={onClose} className="bg-indigo-600 text-white px-6 py-2.5 rounded-xl font-bold text-sm hover:bg-indigo-700 shadow-md shadow-indigo-200 transition-all">Understood</button>
        </div>
      </div>
    </div>
  );
}