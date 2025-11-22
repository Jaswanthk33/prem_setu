import { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { supabase } from './supabaseClient';
import LandingPage from './components/LandingPage'; // <--- Import the new file
import PhotoGallery from './components/PhotoGallery';
import Dashboard from './components/Dashboard';

// A wrapper to handle the "Active Job" state within the Home Route
function HomeWrapper({ user }: { user: any }) {
  const [activeJobId, setActiveJobId] = useState<string | null>(null);

  if (activeJobId) {
    return <PhotoGallery jobId={activeJobId} userEmail={user?.email} />;
  }

  return (
    <LandingPage 
      user={user} 
      onJobCreated={(id) => setActiveJobId(id)}
      onLoginClick={() => {}} // Optional: Add scroll logic if needed
    />
  );
}

function App() {
  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });

    return () => subscription.unsubscribe();
  }, []);

  return (
    <Router>
      <Routes>
        {/* Use the wrapper for the root path */}
        <Route path="/" element={<HomeWrapper user={user} />} />
        <Route path="/dashboard" element={<Dashboard />} />
      </Routes>
    </Router>
  );
}

export default App;