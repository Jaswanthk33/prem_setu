import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../supabaseClient';
import JSZip from 'jszip';
import { saveAs } from 'file-saver';
import { getApiUrl } from '../config'; // <--- IMPORT THIS

interface Photo {
  id: string;
  url: string;
  index: number;
  created_at: string;
  theme_name?: string;
}

interface Order {
  id: string;
  created_at: string;
  amount_in_paise: number;
  razorpay_payment_id: string;
  status: string;
}

export default function Dashboard() {
  const navigate = useNavigate();
  const [user, setUser] = useState<any>(null);
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'memories' | 'settings'>('memories');
  
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [downloading, setDownloading] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [isDeletingAccount, setIsDeletingAccount] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);

  // 1. INITIALIZE
  useEffect(() => {
    const init = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (session) {
        setUser(session.user);
        fetchData(session.user.id);
      } else {
        const { data: authListener } = supabase.auth.onAuthStateChange((event, session) => {
          if (session) {
            setUser(session.user);
            fetchData(session.user.id);
          } else setTimeout(() => { if (!user) navigate('/'); }, 1000);
        });
        return () => authListener.subscription.unsubscribe();
      }
    };
    init();
  }, [navigate]);

  const fetchData = async (userId: string) => {
    try {
      // FIX: Use getApiUrl
      const memRes = await fetch(getApiUrl(`/get-memories?userId=${userId}`));
      const memData = await memRes.json();
      if (memData.photos) setPhotos(memData.photos);

      const { data: orderData } = await supabase
        .from('orders')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });
      
      if (orderData) setOrders(orderData);

    } catch (err) { console.error(err); } finally { setLoading(false); }
  };

  // --- ACTIONS ---

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    navigate('/');
  };

  const downloadImage = async (url: string, filename: string) => {
    try {
      const response = await fetch(url);
      const blob = await response.blob();
      const blobUrl = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(blobUrl);
    } catch (err) {
      window.open(url, '_blank');
    }
  };

  const handleDeletePhoto = async (photoId: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (!confirm("Permanently delete this photo?")) return;
    setDeletingId(photoId);
    try {
      // FIX: Use getApiUrl
      await fetch(getApiUrl('/delete-photo'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ photoId, userId: user.id })
      });
      setPhotos(prev => prev.filter(p => p.id !== photoId));
      if (lightboxIndex !== null) setLightboxIndex(null);
    } catch (err) { alert("Failed to delete"); } finally { setDeletingId(null); }
  };

  const handleDeleteAccount = async () => {
    const confirmation = prompt("Type 'DELETE' to permanently delete account & photos.");
    if (confirmation !== 'DELETE') return;
    setIsDeletingAccount(true);
    try {
      // FIX: Use getApiUrl
      await fetch(getApiUrl('/delete-account'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: user.id, email: user.email })
      });
      await supabase.auth.signOut();
      navigate('/');
    } catch (err) { alert("Failed to delete account"); setIsDeletingAccount(false); }
  };

  const handleDownloadAll = async () => {
    setDownloading(true);
    const zip = new JSZip();
    const folder = zip.folder("Baby_Magic_Memories");
    try {
      const promises = photos.map(async (photo, index) => {
        const response = await fetch(photo.url);
        const blob = await response.blob();
        folder?.file(`memory_${index + 1}.jpg`, blob);
      });
      await Promise.all(promises);
      const content = await zip.generateAsync({ type: "blob" });
      saveAs(content, "My_Baby_Memories.zip");
    } catch (error) { alert("Download failed."); } finally { setDownloading(false); }
  };

  const nextImage = (e: any) => { e.stopPropagation(); setLightboxIndex((prev: any) => (prev + 1) % photos.length); };
  const prevImage = (e: any) => { e.stopPropagation(); setLightboxIndex((prev: any) => (prev - 1 + photos.length) % photos.length); };

  if (loading) return <div className="min-h-screen flex items-center justify-center bg-brand-cream"><div className="animate-spin rounded-full h-12 w-12 border-4 border-brand-primary border-t-transparent"></div></div>;

  return (
    <div className="min-h-screen bg-brand-cream pb-24 font-sans text-brand-dark">
      
      {/* NAVBAR */}
      <nav className="bg-white border-b border-rose-100 px-4 md:px-8 py-3 flex justify-between items-center sticky top-0 z-40 shadow-sm">
        <div className="flex items-center space-x-2 font-serif font-bold text-stone-900 cursor-pointer" onClick={() => setActiveTab('memories')}>
           <span className="text-2xl">👶</span> <span className="hidden md:inline text-lg">Baby Memory Magic</span>
        </div>
        
        <div className="flex items-center space-x-6">
          <div className="hidden md:flex space-x-1 bg-stone-50 p-1 rounded-lg border border-stone-200">
             <button onClick={() => setActiveTab('memories')} className={`px-4 py-1.5 rounded-md text-sm font-medium transition-all ${activeTab === 'memories' ? 'bg-white text-brand-primary shadow-sm font-bold' : 'text-stone-500 hover:text-stone-700'}`}>My Album</button>
             <button onClick={() => setActiveTab('settings')} className={`px-4 py-1.5 rounded-md text-sm font-medium transition-all ${activeTab === 'settings' ? 'bg-white text-brand-primary shadow-sm font-bold' : 'text-stone-500 hover:text-stone-700'}`}>Settings</button>
          </div>

          <div className="relative">
            <button onClick={() => setIsProfileOpen(!isProfileOpen)} className="flex items-center space-x-2 focus:outline-none">
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-brand-primary to-rose-400 text-white flex items-center justify-center font-bold text-lg shadow-md border-2 border-white ring-2 ring-transparent hover:ring-rose-100 transition-all">{user?.email?.charAt(0).toUpperCase()}</div>
            </button>
            {isProfileOpen && (
              <>
                <div className="fixed inset-0 z-40 cursor-default" onClick={() => setIsProfileOpen(false)}></div>
                <div className="absolute right-0 mt-3 w-56 bg-white rounded-2xl shadow-xl border border-stone-100 z-50 overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200">
                  <div className="px-4 py-3 border-b border-stone-50 bg-stone-50/50">
                    <p className="text-xs text-stone-400 uppercase font-bold tracking-wider">Signed in as</p>
                    <p className="text-sm font-medium text-stone-900 truncate">{user?.email}</p>
                  </div>
                  <div className="py-1">
                    <button onClick={() => { setActiveTab('memories'); setIsProfileOpen(false); }} className="w-full text-left px-4 py-2 text-sm text-stone-600 hover:bg-brand-cream hover:text-brand-primary flex items-center space-x-2">
                      <span>📸</span> <span>My Memories</span>
                    </button>
                    <button onClick={() => { setActiveTab('settings'); setIsProfileOpen(false); }} className="w-full text-left px-4 py-2 text-sm text-stone-600 hover:bg-brand-cream hover:text-brand-primary flex items-center space-x-2">
                      <span>⚙️</span> <span>Order History</span>
                    </button>
                  </div>
                  <div className="border-t border-stone-50 py-1">
                    <button onClick={handleSignOut} className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50 font-medium flex items-center space-x-2">
                      <span>🚪</span> <span>Sign Out</span>
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </nav>

      {/* MOBILE TABS */}
      <div className="md:hidden flex justify-center space-x-8 py-3 bg-white border-b border-rose-50 text-sm font-medium text-stone-400 sticky top-[65px] z-30">
          <button onClick={() => setActiveTab('memories')} className={`${activeTab === 'memories' ? 'text-brand-primary border-b-2 border-brand-primary font-bold' : ''} pb-1`}>Memories</button>
          <button onClick={() => setActiveTab('settings')} className={`${activeTab === 'settings' ? 'text-brand-primary border-b-2 border-brand-primary font-bold' : ''} pb-1`}>Settings</button>
      </div>

      <div className="max-w-6xl mx-auto px-4 py-10">
        
        {/* --- TAB: MEMORIES --- */}
        {activeTab === 'memories' && (
          <>
            <div className="flex flex-col md:flex-row justify-between items-end mb-10 border-b border-rose-100 pb-6">
              <div>
                <h1 className="font-serif text-4xl font-bold text-stone-900 tracking-tight">My Album</h1>
                <p className="text-stone-500 mt-2 font-medium">{photos.length} unlocked memories.</p>
              </div>
              <div className="flex space-x-3 mt-4 md:mt-0">
                 {photos.length > 0 && (
                    <button onClick={handleDownloadAll} disabled={downloading} className="hidden md:flex bg-white border border-stone-200 px-5 py-2.5 rounded-xl text-sm font-bold text-stone-600 hover:bg-stone-50 items-center space-x-2 transition-colors shadow-sm">
                      {downloading ? <span>Zipping...</span> : <> <svg className="w-5 h-5 text-stone-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg> <span>Download All</span> </>}
                    </button>
                 )}
                 <button onClick={() => navigate('/?action=upload')} className="bg-gradient-to-r from-brand-primary to-rose-600 text-white px-6 py-2.5 rounded-xl text-sm font-bold hover:shadow-lg hover:shadow-rose-200 transition-all flex items-center space-x-2 active:scale-95">
                    <span>+ New Photoshoot</span>
                 </button>
              </div>
            </div>

            {photos.length === 0 ? (
              <div className="text-center py-24 bg-white rounded-[2rem] border border-dashed border-rose-200 shadow-sm">
                <div className="text-6xl mb-6 opacity-80 grayscale">📸</div>
                <h3 className="font-serif text-2xl font-bold text-stone-900">Your album is empty</h3>
                <p className="text-stone-500 mt-2 mb-8 max-w-sm mx-auto">Start your first AI photoshoot to see the magic here.</p>
                <button onClick={() => navigate('/?action=upload')} className="text-brand-primary font-bold hover:underline">Create First Memory &rarr;</button>
              </div>
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                {photos.map((photo, idx) => (
                  <div key={photo.id} className="bg-white rounded-2xl shadow-sm overflow-hidden border border-stone-100 group hover:shadow-xl hover:shadow-rose-100/50 transition-all duration-300">
                    <div onClick={() => setLightboxIndex(idx)} className="relative aspect-[3/4] cursor-pointer overflow-hidden">
                      <img src={photo.url} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" loading="lazy" />
                      <div className="absolute inset-0 bg-stone-900/40 opacity-0 group-hover:opacity-100 transition-opacity duration-300 hidden md:flex items-center justify-center space-x-3 backdrop-blur-sm">
                         <button title="View" className="p-3 bg-white/20 backdrop-blur-md rounded-full text-white hover:bg-white hover:text-brand-primary transition-all"><svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4" /></svg></button>
                         <button title="Download" onClick={(e) => { e.stopPropagation(); downloadImage(photo.url, `Baby_Memory_${idx + 1}.jpg`); }} className="p-3 bg-white/20 backdrop-blur-md rounded-full text-white hover:bg-white hover:text-brand-primary transition-all"><svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg></button>
                         <button title="Delete" onClick={(e) => handleDeletePhoto(photo.id, e)} className="p-3 bg-red-500/80 backdrop-blur-md rounded-full text-white hover:bg-red-600 transition-all"><svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg></button>
                      </div>
                    </div>
                    {/* MOBILE FOOTER ACTIONS */}
                    <div className="flex md:hidden border-t border-stone-100 divide-x divide-stone-100">
                      <button onClick={() => downloadImage(photo.url, `Baby_Memory_${idx + 1}.jpg`)} className="flex-1 py-3 flex justify-center text-stone-500 hover:bg-stone-50 active:bg-stone-100"><svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg></button>
                      <button onClick={() => setLightboxIndex(idx)} className="flex-1 py-3 flex justify-center text-brand-primary hover:bg-rose-50 active:bg-rose-100"><svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4" /></svg></button>
                      <button onClick={(e) => handleDeletePhoto(photo.id, e)} className="flex-1 py-3 flex justify-center text-red-400 hover:bg-red-50 active:bg-red-100"><svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg></button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {/* --- TAB: SETTINGS --- */}
        {activeTab === 'settings' && (
          <div className="max-w-2xl mx-auto space-y-8 animate-fade-in-up">
             <div className="bg-white p-8 rounded-3xl border border-rose-100 shadow-sm">
               <h3 className="font-serif text-xl font-bold text-stone-900 mb-6">Account Details</h3>
               <div className="flex justify-between text-sm p-4 bg-brand-paper rounded-xl border border-stone-100">
                 <span className="text-stone-500">Email</span>
                 <span className="font-medium text-stone-900">{user?.email}</span>
               </div>
             </div>
             <div className="bg-white p-8 rounded-3xl border border-rose-100 shadow-sm">
                <h3 className="font-serif text-xl font-bold text-stone-900 mb-6">Order History</h3>
                {orders.length === 0 ? <p className="text-stone-400 text-sm italic">No orders yet.</p> : (
                  <div className="space-y-4">
                    {orders.map(order => (
                      <div key={order.id} className="flex justify-between items-center p-4 bg-brand-paper rounded-xl border border-stone-100 hover:border-rose-200 transition-colors">
                        <div>
                          <div className="text-xs text-stone-400 font-bold uppercase tracking-wide">{new Date(order.created_at).toLocaleDateString()}</div>
                          <div className="text-sm mt-1 text-stone-600 font-mono">ID: {order.razorpay_payment_id || 'Pending'}</div>
                        </div>
                        <div className="text-right">
                          <div className="font-bold text-stone-900">₹{order.amount_in_paise / 100}</div>
                          <div className={`text-[10px] font-bold uppercase px-2 py-1 rounded-full inline-block mt-1 ${order.status === 'paid' ? 'bg-green-100 text-green-700' : 'bg-orange-100 text-orange-700'}`}>{order.status}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
             </div>
             <div className="bg-red-50 p-8 rounded-3xl border border-red-100">
                <h3 className="font-serif text-xl font-bold text-red-900 mb-2">Danger Zone</h3>
                <p className="text-red-700/70 text-sm mb-6">Permanently delete your account and all photos. This cannot be undone.</p>
                <button onClick={handleDeleteAccount} disabled={isDeletingAccount} className="w-full bg-white border border-red-200 text-red-600 font-bold py-3.5 rounded-xl hover:bg-red-50 transition-colors shadow-sm">{isDeletingAccount ? 'Deleting...' : 'Delete Account'}</button>
             </div>
          </div>
        )}
      </div>

      {/* --- LIGHTBOX OVERLAY --- */}
      {lightboxIndex !== null && (
        <div className="fixed inset-0 z-[100] bg-stone-900/95 backdrop-blur-md flex flex-col animate-fade-in-up duration-200">
           <div className="flex justify-between items-center p-4 text-white">
             <div className="text-sm font-medium opacity-80 font-serif">{lightboxIndex + 1} <span className="text-white/30 mx-2">/</span> {photos.length}</div>
             <button onClick={() => setLightboxIndex(null)} className="p-2 hover:bg-white/10 rounded-full"><svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg></button>
           </div>
           <div className="flex-1 relative flex items-center justify-center" onClick={() => setLightboxIndex(null)}>
             <button onClick={prevImage} className="absolute left-4 p-3 bg-white/10 rounded-full text-white hover:bg-white/20 hidden md:block"><svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg></button>
             <img src={photos[lightboxIndex].url} className="max-h-[75vh] max-w-full object-contain shadow-2xl border-4 border-white rounded-lg" onClick={e => e.stopPropagation()} />
             <button onClick={nextImage} className="absolute right-4 p-3 bg-white/10 rounded-full text-white hover:bg-white/20 hidden md:block"><svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" /></svg></button>
           </div>
           <div className="bg-stone-900/90 p-6 flex justify-between items-center safe-area-pb border-t border-white/10">
              <button onClick={() => handleDeletePhoto(photos[lightboxIndex].id)} disabled={deletingId === photos[lightboxIndex].id} className="text-red-400 hover:text-red-300 font-medium text-sm flex items-center space-x-2 px-4 py-2 hover:bg-white/5 rounded-lg transition-colors">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                <span>{deletingId === photos[lightboxIndex].id ? 'Deleting...' : 'Delete'}</span>
              </button>

              <a onClick={() => downloadImage(photos[lightboxIndex].url, `Memory_${lightboxIndex+1}.jpg`)} className="bg-white text-stone-900 px-8 py-3 rounded-full font-bold text-sm hover:bg-brand-secondary hover:text-white cursor-pointer flex items-center space-x-2 transition-colors shadow-lg">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
                <span>Download HD</span>
              </a>
           </div>
        </div>
      )}
    </div>
  );
}