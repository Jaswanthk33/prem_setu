import { useState, useRef, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import UploadZone from './UploadZone';
import LoginModal from './LoginModal';
import LegalModal from './LegalModal';

// --- IMPORT LOCAL ASSETS ---
import heroImg1 from '../assets/baby-hero-1.jpg'; 
import heroImg2 from '../assets/baby-hero-2.jpg'; 
import heroImg3 from '../assets/baby-hero-3.jpg'; 
import heroImg4 from '../assets/baby-hero-4.jpg'; 
import sliderBefore from '../assets/baby-hero-5.jpg'; 
import sliderAfter from '../assets/Gemini_Generated_Image_dri419dri419dri4.png'; 

interface LandingPageProps {
  user: any;
  onJobCreated: (jobId: string) => void;
  onLoginClick: () => void; 
}

// Use the local imports in the array
const DEMO_IMGS = [heroImg1, heroImg2, heroImg3, heroImg4];

// --- FLOATING PHOTO COMPONENT ---
// --- FLOATING PHOTO COMPONENT (Larger Size) ---
const FloatingPhoto = ({ src, className, delay }: { src: string, className: string, delay?: boolean }) => (
  <div className={`pointer-events-none ${className} ${delay ? 'animate-float-delayed' : 'animate-float'}`}>
    <div className="p-2 bg-white rounded-2xl shadow-2xl shadow-indigo-500/20 transform hover:scale-105 transition-transform duration-500">
      {/* Responsive Sizing: w-40 on Laptop, w-56 on Desktop */}
      <img src={src} alt="Baby Portrait" className="w-40 h-40 xl:w-56 xl:h-56 object-cover rounded-xl" />
    </div>
  </div>
);

// --- INFINITE MARQUEE COMPONENT ---
const ThemeMarquee = () => {
  const themes = [
    "🚀 Little Astronaut", "👑 Royal Prince", "🧚 Garden Fairy", "🕉️ Little Krishna", 
    "🦁 Jungle Cub", "👩‍🍳 Master Chef", "🦸 Super Baby", "🧜‍♀️ Little Mermaid", 
    "🧘 Zen Master", "🎻 Baby Mozart", "🐻 Cozy Bear", "🏎️ Race Car Driver"
  ];

  return (
    <div className="w-full bg-brand-primary/5 border-y border-brand-primary/10 overflow-hidden py-4 flex relative z-10">
      <div className="animate-marquee whitespace-nowrap flex items-center space-x-12">
        {[...themes, ...themes, ...themes].map((theme, i) => (
          <span key={i} className="text-sm font-bold text-brand-primary/80 uppercase tracking-wider font-serif flex items-center">
            <span className="mr-3 text-xl opacity-50">•</span> {theme}
          </span>
        ))}
      </div>
    </div>
  );
};

// --- COMPARISON SLIDER ---
const ComparisonSlider = () => {
  const [sliderPosition, setSliderPosition] = useState(50);
  const [isDragging, setIsDragging] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const handleMove = (event: any) => {
    if (!containerRef.current) return;
    const { left, width } = containerRef.current.getBoundingClientRect();
    const pageX = event.touches ? event.touches[0].pageX : event.pageX;
    const position = ((pageX - left) / width) * 100;
    setSliderPosition(Math.min(100, Math.max(0, position)));
  };
  const onMouseDown = () => setIsDragging(true);
  const onMouseUp = () => setIsDragging(false);
  
  useEffect(() => {
    const handleGlobalMove = (e: any) => isDragging && handleMove(e);
    const handleGlobalUp = () => setIsDragging(false);
    if (isDragging) {
      window.addEventListener('mousemove', handleGlobalMove);
      window.addEventListener('mouseup', handleGlobalUp);
      window.addEventListener('touchmove', handleGlobalMove);
      window.addEventListener('touchend', handleGlobalUp);
    }
    return () => {
      window.removeEventListener('mousemove', handleGlobalMove);
      window.removeEventListener('mouseup', handleGlobalUp);
      window.removeEventListener('touchmove', handleGlobalMove);
      window.removeEventListener('touchend', handleGlobalUp);
    };
  }, [isDragging]);

  return (
    <div className="relative w-full max-w-lg mx-auto aspect-[1/1] md:aspect-[4/5] rounded-3xl overflow-hidden shadow-2xl shadow-brand-primary/20 select-none cursor-ew-resize group border-4 border-white" 
         ref={containerRef} onMouseDown={onMouseDown} onTouchStart={onMouseDown}>
      
      {/* AFTER IMAGE (AI Result) */}
      <img src={sliderAfter} alt="After" className="absolute inset-0 w-full h-full object-cover pointer-events-none" />
      <div className="absolute top-4 right-4 bg-brand-primary text-white text-xs font-bold px-3 py-1 rounded-full shadow-lg z-10 tracking-widest font-sans">✨ MAGIC</div>
      
      {/* BEFORE IMAGE (Original) */}
      <div className="absolute inset-0 w-full h-full overflow-hidden pointer-events-none" style={{ clipPath: `inset(0 ${100 - sliderPosition}% 0 0)` }}>
        <img src={sliderBefore} alt="Before" className="absolute inset-0 w-full h-full object-cover grayscale-[20%]" />
        <div className="absolute top-4 left-4 bg-stone-800/80 text-white text-xs font-bold px-3 py-1 rounded-full backdrop-blur-md tracking-widest font-sans">ORIGINAL</div>
      </div>
      
      {/* Slider Handle */}
      <div className="absolute top-0 bottom-0 w-1 bg-white cursor-ew-resize shadow-[0_0_10px_rgba(0,0,0,0.5)]" style={{ left: `${sliderPosition}%` }}>
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-10 h-10 bg-white rounded-full shadow-xl flex items-center justify-center text-brand-primary">
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l4-4 4 4m0 6l-4 4-4-4" /></svg>
        </div>
      </div>
    </div>
  );
};

export default function LandingPage({ user, onJobCreated }: LandingPageProps) {
  const navigate = useNavigate();
  const location = useLocation();
  
  const [activeFaq, setActiveFaq] = useState<number | null>(null);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [legalModalType, setLegalModalType] = useState<'privacy' | 'terms' | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    if (params.get('action') === 'upload') {
      setShowUploadModal(true);
      window.history.replaceState({}, '', '/');
    }
  }, [location]);

  const faqs = [
    { q: "Will the AI change my baby’s face?", a: "No. Your baby’s face remains natural and true — we only enhance the setting, costume, and magic around them." },
    { q: "Do I pay first?", a: "No. You see 30 magical previews first. You only pay ₹499 if you love them and want to unlock the high-resolution gallery." },
    { q: "What if my baby was sleeping?", a: "Perfect! Some of the cutest portraits come from sleepy yawns and tiny pouts. Our AI handles sleeping faces beautifully." },
    { q: "Is my data safe?", a: "100%. Your original photo is processed securely and permanently deleted from our servers within 24 hours. We are a privacy-first company." },
  ];

  return (
    <div className="min-h-screen bg-brand-cream font-sans text-brand-dark selection:bg-brand-secondary selection:text-white">
      
      {/* NAVBAR */}
      <nav className="flex justify-between items-center px-6 py-6 max-w-7xl mx-auto relative z-30">
        <div className="flex items-center space-x-3">
          <span className="text-3xl filter drop-shadow-sm">🌉</span>
          <span className="font-serif font-bold text-2xl tracking-tight text-brand-primary">PremSetu</span>
        </div>
        <div className="text-sm font-bold">
          {user ? (
            <button onClick={() => navigate('/dashboard')} className="text-brand-primary bg-white px-5 py-2 rounded-full shadow-sm border border-rose-100 hover:shadow-md transition-all">My Gallery</button>
          ) : (
            <button onClick={() => setShowLoginModal(true)} className="text-stone-500 hover:text-brand-primary transition-colors">Login</button>
          )}
        </div>
      </nav>

      {/* HERO SECTION */}
      <section className="relative pt-10 pb-16 px-4 overflow-visible text-center">
        
   {/* HERO SECTION (Grid + Flex Stack) */}
      <section className="relative pt-12 pb-24 px-4 overflow-hidden text-center">
        
        {/* Background Glow */}
        <div className="absolute top-[-10%] left-1/2 -translate-x-1/2 w-[800px] h-[600px] bg-gradient-to-b from-rose-200/40 to-amber-100/40 rounded-full blur-[100px] -z-10"></div>

        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-center relative">
           
           {/* LEFT COLUMN PHOTOS (Stacked Vertically) */}
           {/* Hidden on Mobile, Visible on Desktop */}
           <div className="hidden lg:flex lg:col-span-3 flex-col justify-center items-center space-y-12 xl:space-y-24 h-full">
              {/* Top Left: Tilted Left */}
              <FloatingPhoto src={DEMO_IMGS[0]} className="rotate-[-12deg] self-end mr-4" delay={false} />
              {/* Bottom Left: Tilted Right */}
              <FloatingPhoto src={DEMO_IMGS[1]} className="rotate-[6deg] self-center" delay={true} />
           </div>

           {/* CENTER CONTENT */}
           <div className="col-span-1 lg:col-span-6 relative z-20 flex flex-col items-center py-10">
              <div className="inline-flex items-center space-x-2 bg-white border border-brand-primary/20 rounded-full px-4 py-1.5 mb-6 shadow-sm animate-fade-in-up">
                <span className="flex h-2 w-2 relative">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
                </span>
                <span className="text-[10px] md:text-xs font-bold text-brand-primary tracking-wider uppercase">Preview First • Pay Later</span>
              </div>
              
              <h1 className="font-serif text-5xl md:text-7xl font-semibold text-stone-900 leading-[1.1] mb-6 animate-fade-in-up" style={{ animationDelay: '0.1s' }}>
                They grow while <br className="hidden md:block" />
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-brand-primary to-orange-500">
                  we blink.
                </span>
              </h1>
              
              <p className="text-lg md:text-xl text-stone-600 mb-10 leading-relaxed font-medium animate-fade-in-up" style={{ animationDelay: '0.2s' }}>
                Turn one photo into 30 magical memories. <br/>
                <span className="text-brand-primary font-bold">No studio. No stress. Just love.</span>
              </p>

              <div className="animate-fade-in-up" style={{ animationDelay: '0.3s' }}>
                <button 
                  onClick={() => setShowUploadModal(true)}
                  className="group relative inline-flex items-center justify-center px-10 py-4 font-bold text-white transition-all duration-200 bg-gradient-to-r from-brand-primary to-rose-500 rounded-full hover:shadow-xl hover:shadow-rose-200 hover:-translate-y-1 active:scale-95"
                >
                  <span className="mr-3 text-2xl">✨</span>
                  <span className="text-lg font-serif tracking-wide">Create Baby Photos</span>
                </button>
                <p className="mt-4 text-xs text-stone-400 font-bold uppercase tracking-widest">100% Private • Results in 30 Sec</p>
              </div>
           </div>

           {/* RIGHT COLUMN PHOTOS (Stacked Vertically) */}
           <div className="hidden lg:flex lg:col-span-3 flex-col justify-center items-center space-y-12 xl:space-y-24 h-full">
              {/* Top Right: Tilted Right */}
              <FloatingPhoto src={DEMO_IMGS[2]} className="rotate-[12deg] self-start ml-4" delay={true} />
              {/* Bottom Right: Tilted Left */}
              <FloatingPhoto src={DEMO_IMGS[3]} className="rotate-[-6deg] self-center" delay={false} />
           </div>

        </div>
        
        {/* Social Proof */}
        <div className="mt-8 flex flex-col items-center justify-center space-y-2 animate-fade-in-up" style={{ animationDelay: '0.4s' }}>
           {/* ... (Keep Social Proof code same) ... */}
           <div className="flex -space-x-3">
             {[1,2,3,4,5].map(i => (
               <img key={i} className="w-10 h-10 rounded-full border-4 border-brand-cream shadow-sm object-cover" src={`https://i.pravatar.cc/100?img=${i + 25}`} alt="User" />
             ))}
             <div className="w-10 h-10 rounded-full border-4 border-brand-cream bg-white flex items-center justify-center text-xs font-bold text-brand-primary shadow-sm">+5k</div>
          </div>
          <div className="flex items-center space-x-1">
            {[1,2,3,4,5].map(i => <svg key={i} className="w-4 h-4 text-yellow-400" fill="currentColor" viewBox="0 0 20 20"><path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" /></svg>)}
            <span className="text-sm text-gray-600 font-medium ml-2">Trusted by 5,000+ parents</span>
          </div>
        </div>
      </section>
      </section>

      {/* MARQUEE */}
      <ThemeMarquee />

      {/* HOW IT WORKS */}
      <section className="py-20 bg-white relative z-10">
        <div className="max-w-5xl mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="font-serif text-4xl font-bold text-stone-900 mb-4">Simple. Magical. Safe.</h2>
            <p className="text-stone-500 max-w-md mx-auto">We built PremSetu to be the easiest way to preserve your baby's tiny moments.</p>
          </div>
          <div className="grid md:grid-cols-3 gap-8">
            {[
              { icon: "📸", color: "bg-blue-100 text-blue-600", title: "1. Upload One Photo", desc: "Sleeping, smiling, or messy hair. Even a simple phone photo works perfectly." },
              { icon: "🧚", color: "bg-purple-100 text-purple-600", title: "2. We Add Magic", desc: "Our AI creates 30 unrepeatable portraits. Krishna, Fairy, Astronaut, and more." },
              { icon: "💖", color: "bg-green-100 text-green-600", title: "3. Keep Forever", desc: "Pick your favorite 20 memories for just ₹499. Perfect for framing." }
            ].map((step, i) => (
              <div key={i} className="bg-brand-paper p-8 rounded-3xl border border-stone-100 hover:border-rose-100 hover:shadow-xl hover:shadow-rose-50/50 transition-all duration-300 text-center group">
                <div className={`w-16 h-16 mx-auto ${step.color} rounded-2xl flex items-center justify-center text-3xl mb-6 transform group-hover:scale-110 transition-transform duration-300`}>{step.icon}</div>
                <h3 className="font-serif text-xl font-bold text-stone-800 mb-3">{step.title}</h3>
                <p className="text-stone-500 leading-relaxed font-medium">{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* EMOTIONAL HOOK */}
      <section className="py-24 px-4 bg-brand-cream">
         <div className="max-w-4xl mx-auto text-center">
            <h2 className="font-serif text-3xl md:text-5xl font-bold text-stone-900 leading-tight mb-8">"There are only so many firsts..."</h2>
            <p className="text-xl text-stone-600 leading-relaxed max-w-2xl mx-auto mb-12">
              The first yawn, the sleepy smiles, the way their tiny fingers wrap around yours. 
              These moments happen once. And then they’re gone. <br/><br/>
              <strong>PremSetu</strong> is the bridge of love that keeps them close — always.
            </p>
            <div className="w-24 h-1 bg-brand-secondary mx-auto rounded-full opacity-50"></div>
         </div>
      </section>

      {/* TRANSFORMATION */}
      <section className="py-24 px-4 bg-white">
        <div className="max-w-5xl mx-auto text-center">
          <h2 className="font-serif text-4xl font-bold text-stone-900 mb-4">See the Transformation</h2>
          <p className="text-stone-500 mb-12 font-medium">Drag the slider to see the magic</p>
          <ComparisonSlider />
          <div className="mt-16">
             <button onClick={() => setShowUploadModal(true)} className="bg-stone-900 text-white hover:bg-black font-bold py-4 px-10 rounded-full transition-colors text-lg shadow-lg">Start Your Transformation</button>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="py-24 bg-brand-cream px-4">
        <div className="max-w-3xl mx-auto">
          <h2 className="font-serif text-3xl font-bold text-center mb-12 text-stone-900">Common Questions</h2>
          <div className="space-y-4">
            {faqs.map((item, i) => (
              <div key={i} className="bg-white rounded-2xl overflow-hidden border border-rose-100 shadow-sm hover:shadow-md transition-all">
                <button onClick={() => setActiveFaq(activeFaq === i ? null : i)} className="w-full text-left px-8 py-6 font-bold flex justify-between items-center focus:outline-none text-stone-800">
                  {item.q}
                  <span className={`text-brand-primary text-2xl transition-transform duration-300 ${activeFaq === i ? 'rotate-45' : ''}`}>+</span>
                </button>
                <div className={`px-8 text-stone-600 leading-relaxed overflow-hidden transition-all duration-300 ease-in-out ${activeFaq === i ? 'max-h-40 pb-8 opacity-100' : 'max-h-0 opacity-0'}`}>{item.a}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="py-16 text-center border-t border-stone-100 bg-white">
        <div className="text-4xl mb-4">🌉</div>
        <h4 className="font-serif text-xl font-bold text-stone-900 mb-2">PremSetu</h4>
        <p className="text-stone-400 text-sm mb-8 italic">"Because these days never come back. But these memories can."</p>
        <div className="flex justify-center space-x-6 text-sm font-bold text-stone-500">
          <button onClick={() => setLegalModalType('privacy')} className="hover:text-brand-primary transition-colors">Privacy Policy</button>
          <button onClick={() => setLegalModalType('terms')} className="hover:text-brand-primary transition-colors">Terms of Service</button>
          <a href="mailto:love@premsetu.in" className="hover:text-brand-primary transition-colors">Contact Us</a>
        </div>
      </footer>

      {/* MODALS */}
      {showUploadModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-stone-900/60 backdrop-blur-md p-4 animate-in fade-in duration-200">
          <div className="relative w-full max-w-md bg-transparent animate-in zoom-in-95 duration-300">
            <button onClick={() => setShowUploadModal(false)} className="absolute -top-12 right-0 text-white/80 hover:text-white transition-colors p-2 bg-white/10 rounded-full">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
            </button>
            <UploadZone onJobCreated={onJobCreated} userEmail={user?.email} />
          </div>
        </div>
      )}

      <LoginModal isOpen={showLoginModal} onClose={() => setShowLoginModal(false)} />
      <LegalModal type={legalModalType} onClose={() => setLegalModalType(null)} />
    </div>
  );
}