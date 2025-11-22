import { useEffect, useState } from 'react';
import confetti from 'canvas-confetti';
import JSZip from 'jszip';
import { saveAs } from 'file-saver';
import { useNavigate } from 'react-router-dom';
import LoadingScreen from './LoadingScreen';
import { getApiUrl } from '../config';
import CheckoutModal from './CheckoutModal';

interface Photo {
  id: string;
  url: string;
  index: number;
  theme_name?: string;
}

interface GalleryProps {
  jobId: string;
  userEmail?: string;
}

const BASE_PRICE = 499; 
const INCLUDED_COUNT = 20;
const EXTRA_PRICE = 20; 

const THEME_NAMES = [
  "Little Astronaut", "Cozy Bear", "Future CEO", "Royal Highness", 
  "Master Chef", "Super Baby", "Zen Master", "Island Vibes",
  "Winter Wonderland", "Vintage Classic", "Cyber Explorer", "Garden Fairy",
  "Rockstar", "Scholar", "Deep Sea Diver", "Safari Guide",
  "Time Traveler", "Jungle Explorer", "Pilot", "Artist"
];

// --- WATERMARK COMPONENT ---
const WatermarkOverlay = () => (
  <div className="absolute inset-0 z-20 pointer-events-none overflow-hidden opacity-[0.2] select-none flex flex-wrap content-center justify-center">
    {Array.from({ length: 12 }).map((_, i) => (
      <div key={i} className="w-[120%] flex justify-around transform -rotate-12 -translate-x-10 mb-12">
        {Array.from({ length: 6 }).map((_, j) => (
          <span key={j} className="text-white font-black text-lg uppercase tracking-widest drop-shadow-md whitespace-nowrap">
            PREVIEW • PREVIEW •
          </span>
        ))}
      </div>
    ))}
  </div>
);

export default function PhotoGallery({ jobId, userEmail }: GalleryProps) {
  const navigate = useNavigate();
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [status, setStatus] = useState<string>('pending');
  const [loading, setLoading] = useState(true);
  const [isPaid, setIsPaid] = useState(false);
  const [isZipping, setIsZipping] = useState(false);
  
  // UI States
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [showCheckoutModal, setShowCheckoutModal] = useState(false);

  // 1. Polling Logic
  useEffect(() => {
    let intervalId: any;
    const checkStatus = async () => {
      try {
        const res = await fetch(getApiUrl(`/job-previews?jobId=${jobId}`));
        if (!res.ok) return;
        const data = await res.json();
        setStatus(data.status);

        if (data.status === 'generated' || data.status === 'completed') {
          setPhotos(data.photos);
          setLoading(false);
          clearInterval(intervalId);
          
          if (selectedIds.size === 0) {
             const initialSelection = new Set(data.photos.slice(0, INCLUDED_COUNT).map((p: Photo) => p.id));
             setSelectedIds(initialSelection as Set<string>);
          }
        }
      } catch (err) { console.error("Polling error", err); }
    };
    checkStatus();
    intervalId = setInterval(checkStatus, 3000);
    return () => clearInterval(intervalId);
  }, [jobId]);

  // 2. Confetti
  const triggerCelebration = () => {
    const duration = 3 * 1000;
    const animationEnd = Date.now() + duration;
    const colors = ['#E11D48', '#F59E0B', '#FFF1F2', '#14B8A6'];
    const defaults = { startVelocity: 30, spread: 360, ticks: 60, zIndex: 100, colors };

    const randomInRange = (min: number, max: number) => Math.random() * (max - min) + min;

    const interval: any = setInterval(function() {
      const timeLeft = animationEnd - Date.now();
      if (timeLeft <= 0) return clearInterval(interval);
      const particleCount = 50 * (timeLeft / duration);
      confetti({ ...defaults, particleCount, origin: { x: randomInRange(0.1, 0.3), y: Math.random() - 0.2 } });
      confetti({ ...defaults, particleCount, origin: { x: randomInRange(0.7, 0.9), y: Math.random() - 0.2 } });
    }, 250);
  };

  // 3. Share Logic
  const handleShareOrSave = async (photoUrl: string, index: number, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    try {
      const response = await fetch(photoUrl);
      const blob = await response.blob();
      const file = new File([blob], `Baby_Magic_${index}.jpg`, { type: blob.type });

      if (navigator.share && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: 'My Baby Photoshoot', text: 'Check out this photo!' });
      } else {
        saveAs(blob, `Baby_Magic_${index}.jpg`);
      }
    } catch (error) {
      console.error("Sharing failed", error);
      window.open(photoUrl, '_blank');
    }
  };

  // 4. Interactions
  const toggleSelection = (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (isPaid) return; 
    const newSet = new Set(selectedIds);
    if (newSet.has(id)) newSet.delete(id);
    else newSet.add(id);
    setSelectedIds(newSet);
  };

  const openLightbox = (index: number) => setLightboxIndex(index);
  const closeLightbox = () => setLightboxIndex(null);
  
  const nextImage = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (lightboxIndex === null) return;
    setLightboxIndex((lightboxIndex + 1) % photos.length);
  };

  const prevImage = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (lightboxIndex === null) return;
    setLightboxIndex((lightboxIndex - 1 + photos.length) % photos.length);
  };

  // 5. Math & Payment
  const count = selectedIds.size;
  const extraCount = Math.max(0, count - INCLUDED_COUNT);
  const totalPrice = BASE_PRICE + (extraCount * EXTRA_PRICE);

  const handleUnlockClick = () => {
    if (count === 0) return alert("Please select at least 1 photo");
    // Check if user is already logged in via props
    if (userEmail) {
      // User logged in: Show Checkout Modal with pre-filled email to confirm/edit address
      setShowCheckoutModal(true);
    } else {
      // Guest: Show Checkout Modal to capture email & address
      setShowCheckoutModal(true);
    }
  };

  const handlePayment = async (paymentEmail: string, billingDetails: any) => {
    try {
      const response = await fetch(getApiUrl('/create-order'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          jobId, 
          email: paymentEmail, 
          selectedPhotoIds: Array.from(selectedIds),
          billingDetails
        }),
      });
      const orderData = await response.json();
      if (!response.ok) throw new Error(orderData.error);

      const options = {
        key: orderData.keyId,
        amount: orderData.amount,
        currency: orderData.currency,
        name: "PremSetu Memories",
        description: `${count} Photos Unlocked`,
        order_id: orderData.orderId,
        prefill: { email: paymentEmail },
        handler: async function (response: any) {
          try {
             await fetch(getApiUrl('/verify-payment'), {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature
              })
            });
            
            setShowCheckoutModal(false);
            setIsPaid(true);
            setShowSuccessModal(true); 
            triggerCelebration();

            // REDIRECT LOGIC
            // If they were already logged in OR the payment email matches a user, we assume account creation handles the rest.
            // We redirect if we know they are logged in.
            if (userEmail) {
              setTimeout(() => { navigate('/dashboard'); }, 4000);
            } else {
              setTimeout(() => setShowSuccessModal(false), 3500);
            }
          } catch (err) {
            console.error(err);
            setIsPaid(true);
            setShowCheckoutModal(false);
          }
        },
        theme: { color: "#E11D48" }
      };
      const rzp = new (window as any).Razorpay(options);
      rzp.open();
    } catch (error: any) { alert(error.message); }
  };

  const handleDownloadAll = async () => {
    setIsZipping(true);
    const zip = new JSZip();
    const folder = zip.folder("Baby_Magic_Photos");
    try {
      const promises = photos.map(async (photo, index) => {
        const response = await fetch(photo.url);
        const blob = await response.blob();
        folder?.file(`Baby_Theme_${photo.index}.jpg`, blob);
      });
      await Promise.all(promises);
      const content = await zip.generateAsync({ type: "blob" });
      saveAs(content, "Baby_Memory_Magic_Gallery.zip");
    } catch (error) {
      console.error("Zip failed", error);
      alert("Could not zip. Please download individually.");
    } finally {
      setIsZipping(false);
    }
  };

  if (loading && status !== 'generated') {
    return <LoadingScreen />;
  }

  return (
    <div className="w-full max-w-[1400px] mx-auto px-4 pt-8 md:pt-12 pb-32 md:pb-24 animate-fade-in-up duration-700">
      
      {/* HEADER */}
      <div className="flex flex-col md:flex-row justify-between items-end mb-8 border-b border-rose-100 pb-6">
        <div>
          <h2 className="font-serif text-3xl font-bold text-stone-900 tracking-tight">
            {isPaid ? "Your Unlocked Gallery" : "Your Studio Session"}
          </h2>
          <p className="text-stone-500 mt-2 font-medium">
            {isPaid ? "Tap any photo to Save or Share." : "Select the memories you want to keep forever."}
          </p>
        </div>
        
        {/* Desktop Bulk Download Button */}
        {isPaid && (
          <div className="hidden md:block">
             <button onClick={handleDownloadAll} disabled={isZipping} className="bg-green-600 hover:bg-green-700 text-white font-bold py-3 px-8 rounded-xl shadow-lg shadow-green-200 flex items-center space-x-2 transition-all">
              {isZipping ? <span>Zipping...</span> : <span>Download All (ZIP)</span>}
            </button>
          </div>
        )}
      </div>
      
      {/* GRID */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
        {photos.map((photo, idx) => {
          const isSelected = selectedIds.has(photo.id);
          const animDelay = `${idx * 50}ms`;
          
          const themeName = photo.theme_name || `Theme #${photo.index}`;

          return (
            <div 
              key={photo.id} 
              onClick={() => openLightbox(idx)}
              style={{ animationDelay: animDelay }} 
              className={`
                group relative aspect-[3/4] bg-brand-paper rounded-2xl overflow-hidden cursor-pointer 
                shadow-sm hover:shadow-xl transition-all duration-300
                opacity-0 animate-fade-in-up fill-mode-forwards border border-stone-100
                ${!isPaid && isSelected ? 'ring-[3px] ring-brand-primary ring-offset-2' : ''}
                ${isPaid ? 'ring-0' : ''}
              `}
            >
              <img src={photo.url} className={`w-full h-full object-cover transition-transform duration-700 group-hover:scale-105`} loading="lazy" />
              {!isPaid && <WatermarkOverlay />}

              <div className="absolute inset-0 p-3 flex flex-col justify-between opacity-100 transition-opacity">
                <div className="flex justify-end">
                  {!isPaid ? (
                    <button onClick={(e) => toggleSelection(photo.id, e)} className={`w-8 h-8 rounded-full flex items-center justify-center shadow-lg border-[1.5px] transition-all transform active:scale-90 ${isSelected ? 'bg-brand-primary border-brand-primary text-white scale-100' : 'bg-white/20 backdrop-blur-md border-white/60 hover:bg-white/40'}`}>
                      {isSelected && <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>}
                    </button>
                  ) : (
                    <button onClick={(e) => handleShareOrSave(photo.url, photo.index, e)} className="w-9 h-9 rounded-full bg-white/90 hover:bg-white text-green-600 flex items-center justify-center shadow-lg transition-transform active:scale-90">
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg>
                    </button>
                  )}
                </div>
                
                <div className="translate-y-4 group-hover:translate-y-0 transition-transform duration-300">
                  <span className="inline-block px-2 py-1 bg-stone-900/60 backdrop-blur-md rounded-lg text-[10px] font-bold text-white uppercase tracking-wide">
                    {isPaid ? 'HD' : themeName}
                  </span>
                </div>
              </div>
              {!isPaid && isSelected && <div className="absolute inset-0 bg-brand-primary/10 pointer-events-none mix-blend-overlay" />}
            </div>
          );
        })}
      </div>

      {/* LIGHTBOX */}
      {lightboxIndex !== null && (
        <div className="fixed inset-0 z-[100] bg-stone-900/95 backdrop-blur-xl flex flex-col animate-in fade-in duration-200">
          
          <div className="flex justify-between items-center p-4 md:p-6 text-white z-10">
             <div className="flex items-center space-x-3">
               <div className="text-lg font-medium opacity-80">{lightboxIndex + 1} <span className="text-white/30 mx-1">/</span> {photos.length}</div>
               <div className="text-sm font-bold text-brand-secondary uppercase tracking-wider">
                  {photos[lightboxIndex].theme_name || `Theme #${photos[lightboxIndex].index}`}
               </div>
               {!isPaid && (
                 <div className="px-3 py-1 rounded-full bg-white/10 border border-white/10 text-xs font-bold uppercase tracking-wider text-brand-primary">
                   {count} Selected
                 </div>
               )}
             </div>

             <div className="flex items-center space-x-4">
               {isPaid ? (
                 <button onClick={(e) => handleShareOrSave(photos[lightboxIndex].url, photos[lightboxIndex].index, e)} className="flex items-center space-x-2 px-5 py-2 rounded-full font-bold bg-green-600 text-white hover:bg-green-700 transition-colors">
                   <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg>
                   <span>Save</span>
                 </button>
               ) : (
                 <button onClick={() => toggleSelection(photos[lightboxIndex].id)} className={`hidden md:flex items-center space-x-3 px-6 py-2.5 rounded-full font-bold transition-all ${selectedIds.has(photos[lightboxIndex].id) ? 'bg-brand-primary text-white shadow-[0_0_20px_rgba(225,29,72,0.5)]' : 'bg-white/10 hover:bg-white/20 text-white'}`}>
                   {selectedIds.has(photos[lightboxIndex].id) ? <span>Selected</span> : <span>Select This Photo</span>}
                 </button>
               )}
               <button onClick={closeLightbox} className="p-2 hover:bg-white/10 rounded-full"><svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg></button>
             </div>
          </div>

          <div className="flex-1 relative flex items-center justify-center p-4 md:p-10" onClick={closeLightbox}>
            <button onClick={prevImage} className="absolute left-4 md:left-8 p-4 bg-black/20 hover:bg-white/10 rounded-full text-white hover:text-white hidden md:block"><svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 19l-7-7 7-7" /></svg></button>
            <div className="relative max-w-full max-h-full shadow-2xl" onClick={(e) => e.stopPropagation()}>
              <img src={photos[lightboxIndex].url} className="max-h-[80vh] md:max-h-[85vh] w-auto object-contain rounded-sm select-none" />
              {!isPaid && <WatermarkOverlay />}
            </div>
            <button onClick={nextImage} className="absolute right-4 md:right-8 p-4 bg-black/20 hover:bg-white/10 rounded-full text-white hover:text-white hidden md:block"><svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 5l7 7-7 7" /></svg></button>
          </div>
          
           {/* Mobile Controls */}
           {!isPaid && (
             <div className="p-6 pb-8 md:hidden flex justify-between items-center bg-gradient-to-t from-black via-black/80 to-transparent">
                <div className="text-white/60 text-sm font-medium">Swipe to browse</div>
                <button onClick={() => toggleSelection(photos[lightboxIndex].id)} className={`flex items-center space-x-2 px-5 py-3 rounded-full font-bold text-sm transition-all ${selectedIds.has(photos[lightboxIndex].id) ? 'bg-brand-primary text-white shadow-lg' : 'bg-white/20 text-white backdrop-blur-md'}`}>
                    {selectedIds.has(photos[lightboxIndex].id) ? 'Selected' : 'Select'}
                 </button>
             </div>
           )}
        </div>
      )}

      {/* STICKY BOTTOM BAR */}
      <div className={`fixed bottom-0 left-0 right-0 z-50 border-t p-4 pb-6 md:pb-4 shadow-[0_-10px_40px_rgba(0,0,0,0.1)] animate-in slide-in-from-bottom-4 duration-500 ${isPaid ? 'bg-green-50 border-green-200 md:hidden' : 'bg-white/90 backdrop-blur-lg border-rose-100'}`}>
        <div className="max-w-4xl mx-auto flex flex-row justify-between items-center">
          {!isPaid ? (
            <>
              <div className="flex flex-col">
                <div className="flex items-baseline space-x-2">
                  <span className="font-serif text-3xl font-bold text-stone-900 tracking-tight">₹{totalPrice}</span>
                  <span className="text-sm text-stone-400 font-medium line-through decoration-stone-300">₹{(count * 50) + 199}</span>
                </div>
                <div className="text-xs font-bold text-brand-primary uppercase tracking-wide">{count} Photos Included</div>
              </div>
              <button onClick={handleUnlockClick} className="bg-gradient-to-r from-brand-primary to-rose-600 hover:from-rose-600 hover:to-rose-700 text-white font-bold py-3.5 px-8 md:px-12 rounded-xl shadow-lg shadow-rose-200 transform transition-all active:scale-95 hover:-translate-y-0.5 flex items-center space-x-2">
                <span>Unlock Now</span>
              </button>
            </>
          ) : (
            <div className="w-full flex justify-between items-center">
               <div className="text-green-800 font-bold text-sm">Gallery Unlocked</div>
               <button onClick={handleDownloadAll} disabled={isZipping} className="bg-green-600 text-white px-6 py-3 rounded-lg font-bold text-sm shadow-lg flex items-center space-x-2">
                 {isZipping ? <span>Saving...</span> : <span>Save All (ZIP)</span>}
               </button>
            </div>
          )}
        </div>
      </div>

      {/* CHECKOUT MODAL (Replaces Old Email Modal) */}
      <CheckoutModal 
        isOpen={showCheckoutModal} 
        onClose={() => setShowCheckoutModal(false)}
        photoCount={count}
        initialEmail={userEmail}
        onProceed={handlePayment}
      />

      {/* SUCCESS MODAL */}
      {showSuccessModal && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center bg-stone-900/80 backdrop-blur-md p-4 animate-in fade-in duration-300">
          <div className="bg-white rounded-[2rem] shadow-2xl p-8 text-center max-w-sm w-full transform animate-in zoom-in-95 duration-300 relative overflow-hidden border border-stone-100">
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-32 bg-gradient-to-b from-green-50 to-transparent opacity-50 -z-10"></div>
            <div className="w-24 h-24 bg-green-50 rounded-full flex items-center justify-center mx-auto mb-6 animate-bounce border border-green-100 shadow-sm">
              <svg className="w-12 h-12 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>
            </div>
            <h2 className="font-serif text-3xl font-bold text-stone-900 mb-3">Gallery Unlocked!</h2>
            <p className="text-stone-500 font-medium leading-relaxed">Your studio photos are ready. <br/> {userEmail ? "Taking you to your dashboard..." : "Download them below!"}</p>
          </div>
        </div>
      )}

    </div>
  );
}