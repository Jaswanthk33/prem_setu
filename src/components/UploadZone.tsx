import { useState } from 'react';
import { supabase } from '../supabaseClient';
import { getApiUrl } from '../config'; // <--- IMPORT THIS

interface UploadZoneProps {
  onJobCreated: (jobId: string) => void;
  userEmail?: string;
}

export default function UploadZone({ onJobCreated, userEmail }: UploadZoneProps) {
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState('');
  const [isDragOver, setIsDragOver] = useState(false);
  
  // Gender State
  const [gender, setGender] = useState<'boy' | 'girl'>('boy');
  
  // Consent State
  const [hasConsented, setHasConsented] = useState(false);
  const [shakeConsent, setShakeConsent] = useState(false);

  const triggerShake = () => {
    setShakeConsent(true);
    setTimeout(() => setShakeConsent(false), 400); 
  };

  const handleUpload = async (file: File) => {
    if (!hasConsented) {
      triggerShake();
      return;
    }

    try {
      setUploading(true);
      setMessage('');

      const fileExt = file.name.split('.').pop();
      const fileName = `${Date.now()}.${fileExt}`;
      
      const { error: uploadError } = await supabase.storage
        .from('raw-uploads') 
        .upload(fileName, file);

      if (uploadError) throw uploadError;

      const { data: signedData, error: signedError } = await supabase.storage
        .from('raw-uploads')
        .createSignedUrl(fileName, 60 * 60 * 24);

      if (signedError) throw signedError;

      const fileUrl = signedData.signedUrl;
      const emailToSend = userEmail || "guest_user";

      // --- FIX: USE getApiUrl() ---
      const response = await fetch(getApiUrl('/upload'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: emailToSend, 
          storagePath: fileName,
          imageUrl: fileUrl,
          gender: gender 
        }),
      });

      if (!response.ok) throw new Error('Backend registration failed');

      const result = await response.json();
      
      if (result.jobId) {
        onJobCreated(result.jobId);
      }

    } catch (error: any) {
      console.error(error);
      setMessage('Error: ' + error.message);
      setUploading(false);
    }
  };

  const onFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      handleUpload(e.target.files[0]);
    }
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleUpload(e.dataTransfer.files[0]);
    }
  };

  return (
    <div className="w-full flex flex-col items-center animate-fade-in-up duration-700">
      <div className="bg-white w-full rounded-[2.5rem] shadow-2xl shadow-brand-primary/10 overflow-hidden border border-stone-100">
        <div className="bg-gradient-to-b from-brand-cream to-white p-8 text-center pb-2">
          <div className="w-16 h-16 bg-white rounded-2xl shadow-sm mx-auto mb-6 flex items-center justify-center text-3xl border border-rose-50">👶</div>
          <h2 className="font-serif text-2xl font-bold text-stone-800">Upload Baby's Photo</h2>
          <p className="text-stone-500 mt-2 max-w-xs mx-auto text-sm leading-relaxed font-medium">For best results, use a clear close-up. We handle the magic.</p>
        </div>

        <div className="p-8">
          <div className="flex justify-center mb-8">
            <div className="bg-stone-100 p-1.5 rounded-2xl flex relative shadow-inner border border-stone-200">
               <div className={`absolute top-1.5 bottom-1.5 w-[calc(50%-6px)] bg-white rounded-xl shadow-sm border border-stone-100 transition-all duration-300 ease-out ${gender === 'girl' ? 'translate-x-full left-1.5' : 'left-1.5'}`}></div>
               <button onClick={() => setGender('boy')} className={`relative z-10 px-8 py-2 text-sm font-bold rounded-xl transition-colors duration-200 flex items-center space-x-2 ${gender === 'boy' ? 'text-blue-600' : 'text-stone-400 hover:text-stone-600'}`}><span>👦</span> <span>Boy</span></button>
               <button onClick={() => setGender('girl')} className={`relative z-10 px-8 py-2 text-sm font-bold rounded-xl transition-colors duration-200 flex items-center space-x-2 ${gender === 'girl' ? 'text-brand-primary' : 'text-stone-400 hover:text-stone-600'}`}><span>👧</span> <span>Girl</span></button>
            </div>
          </div>

          <div 
            className={`relative group w-full aspect-[4/3] rounded-3xl border-2 border-dashed transition-all duration-300 ease-out flex flex-col items-center justify-center ${isDragOver ? 'border-brand-primary bg-brand-cream scale-[1.02]' : 'border-stone-200 hover:border-brand-primary/40 hover:bg-brand-paper'} ${!hasConsented ? 'opacity-80' : ''}`}
            onDragOver={(e) => { e.preventDefault(); if(hasConsented) setIsDragOver(true); }}
            onDragLeave={() => setIsDragOver(false)}
            onDrop={hasConsented ? onDrop : (e) => { e.preventDefault(); triggerShake(); }}
          >
            <input type="file" accept="image/*" onChange={onFileChange} disabled={uploading || !hasConsented} className="absolute inset-0 w-full h-full opacity-0 cursor-pointer disabled:cursor-default z-10" />
            {!hasConsented && <div onClick={triggerShake} className="absolute inset-0 z-20 cursor-pointer"></div>}
            
            {uploading ? (
              <div className="flex flex-col items-center">
                 <div className="w-14 h-14 border-4 border-brand-cream border-t-brand-primary rounded-full animate-spin mb-4"></div>
                 <span className="text-brand-primary font-bold animate-pulse">Securing Photo...</span>
              </div>
            ) : (
              <>
                <div className={`w-16 h-16 bg-white rounded-full shadow-sm border border-rose-50 flex items-center justify-center mb-4 transition-transform duration-300 ${hasConsented ? 'group-hover:scale-110 group-hover:-rotate-6' : 'grayscale opacity-60'}`}>
                  <svg className={`w-7 h-7 ${hasConsented ? 'text-brand-primary' : 'text-stone-300'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg>
                </div>
                <span className={`font-serif font-bold text-xl ${hasConsented ? 'text-stone-800' : 'text-stone-400'}`}>{hasConsented ? "Tap to Upload" : "Consent Required"}</span>
                <span className="text-stone-400 text-xs mt-2 font-medium uppercase tracking-wider">JPG or PNG</span>
              </>
            )}
          </div>
        </div>

        <div className="px-8 pb-8">
          <div onClick={() => !uploading && setHasConsented(!hasConsented)} className={`flex items-start space-x-3 p-3 rounded-2xl cursor-pointer transition-all duration-200 border ${hasConsented ? 'bg-brand-cream border-rose-100' : 'bg-white border-transparent hover:bg-stone-50'} ${shakeConsent ? 'animate-shake ring-2 ring-red-300 bg-red-50 border-red-100' : ''}`}>
            <div className={`mt-0.5 min-w-[20px] h-5 rounded-md border-2 flex items-center justify-center transition-colors duration-200 ${hasConsented ? 'bg-brand-primary border-brand-primary' : 'border-stone-300 bg-white'}`}>
              {hasConsented && <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>}
            </div>
            <p className="text-xs text-stone-500 leading-relaxed select-none font-medium">I am the parent/guardian. I agree to the <span className="text-brand-primary underline decoration-brand-primary/30">Terms</span> & <span className="text-brand-primary underline decoration-brand-primary/30">Privacy Policy</span>.</p>
          </div>
        </div>

        <div className="bg-brand-paper p-3 flex items-center justify-center space-x-4 border-t border-stone-100">
          <div className="flex items-center text-[10px] text-stone-400 font-bold uppercase tracking-widest">
            <svg className="w-3 h-3 text-green-500 mr-1.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" /></svg> End-to-End Encrypted
          </div>
        </div>
      </div>
      {message && <div className="mt-6 p-4 bg-red-50 text-red-600 text-sm font-bold rounded-xl border border-red-100 animate-fade-in-up shadow-sm">{message}</div>}
    </div>
  );
}