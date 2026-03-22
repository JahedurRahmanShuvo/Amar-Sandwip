import { useState, useEffect, useRef, useMemo } from 'react';
import { 
  GoogleGenAI, 
} from "@google/genai";
import { 
  signInWithPopup, 
  GoogleAuthProvider, 
  onAuthStateChanged, 
  User as FirebaseUser,
  signOut,
  updateProfile
} from 'firebase/auth';
import { 
  doc, 
  getDoc, 
  setDoc, 
  updateDoc, 
  onSnapshot, 
  collection, 
  query, 
  orderBy, 
  addDoc, 
  serverTimestamp,
  getDocs,
  where,
  deleteDoc,
  limit
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import { 
  Settings, 
  MessageSquare, 
  ShieldCheck, 
  LogOut, 
  Send, 
  AlertTriangle, 
  UserX, 
  UserCheck,
  RefreshCw,
  Lock,
  Ship,
  Zap,
  Shield,
  Flame,
  Truck,
  Moon,
  Globe,
  Wrench,
  PhoneCall,
  ShoppingBag,
  Droplet,
  Users,
  Image as ImageIcon,
  Plus,
  Trash2,
  CheckCircle,
  XCircle,
  ChevronRight,
  Search,
  MapPin,
  Clock,
  DollarSign,
  Bell,
  Sun,
  Database,
  ArrowLeft,
  Filter,
  Phone,
  Info,
  User,
  Home,
  ChevronDown,
  Camera,
  Check,
  X,
  Megaphone,
  Waves
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import Markdown from 'react-markdown';

// --- Types ---
interface AppConfig {
  systemInstruction: string;
  maintenanceMode: boolean;
  geminiApiKey?: string;
}

interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  photoURL: string;
  blocked: boolean;
  role: 'admin' | 'user';
  isOnline?: boolean;
  lastActive?: any;
}

interface PublicProfile {
  id: string;
  uid: string;
  name: string;
  category: string;
  type: 'professional' | 'donor';
  phone: string;
  description: string;
  status: 'pending' | 'approved';
  bloodGroup?: string;
  location?: string;
}

interface Vessel {
  id: string;
  name: string;
  type: 'Speedboat' | 'Cargo Boat' | 'Ferry' | 'Ship';
  departureGhat: string;
  arrivalGhat: string;
  departureTime: string;
  arrivalTime: string;
  fare: number;
  status?: string;
  imageUrl?: string;
}

interface EmergencyService {
  id: string;
  name: string;
  category: 'Police' | 'Hospital' | 'Ambulance' | 'Pharmacy' | 'Fire Service';
  phone: string;
  location: string;
}

interface MarketPrice {
  id: string;
  itemName: string;
  category: 'Vegetable' | 'Fish' | 'Meat' | 'Grocery';
  price: string;
  unit: string;
  marketLocation: string;
  lastUpdated: any;
  imageUrl?: string;
}

interface GalleryImage {
  id: string;
  url: string;
  caption: string;
  uploadedBy: string;
  status: 'pending' | 'approved';
  timestamp: any;
}

interface AppNotification {
  id: string;
  title: string;
  message: string;
  timestamp: any;
}

// --- Constants ---
const GHATS = ['কুমিরা', 'বাঁশবাড়িয়া', 'গুপ্তছড়া', 'সীতাকুণ্ড ঘাট'];
const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
const PROFESSIONS = [
  'Doctor', 'Engineer', 'Pharmacist', 'Farmer', 'Shopkeeper', 
  'Mason', 'Electrician', 'Teacher', 'Driver', 'Student', 'Other'
];

// --- Helper Functions ---

const compressImage = (file: File, maxWidth = 800, quality = 0.7): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (event) => {
      const img = new Image();
      img.src = event.target?.result as string;
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let width = img.width;
        let height = img.height;

        if (width > maxWidth) {
          height = (maxWidth / width) * height;
          width = maxWidth;
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx?.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = (err) => reject(err);
    };
    reader.onerror = (err) => reject(err);
  });
};

// --- Components ---

function IntroScreen() {
  return (
    <div className="fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-sandwip-blue text-white font-sans">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 1 }}
        className="text-center"
      >
        <h1 className="mb-3 text-4xl font-bold tracking-tight">আমার সন্দ্বীপ</h1>
        <p className="text-base font-medium text-blue-100 opacity-80 tracking-wide">সন্দ্বীপের সেবা, এখন আপনার হাতের মুঠোয়</p>
      </motion.div>
    </div>
  );
}

// --- Main App Component ---

export default function App() {
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [config, setConfig] = useState<AppConfig | null>(null);
  const [activeTab, setActiveTab] = useState('home');
  const [isAdminMode, setIsAdminMode] = useState(false);
  const [isAdminAuthenticated, setIsAdminAuthenticated] = useState(false);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [lowDataMode, setLowDataMode] = useState(() => localStorage.getItem('sandwip-low-data') === 'true');

  useEffect(() => {
    localStorage.setItem('sandwip-low-data', String(lowDataMode));
  }, [lowDataMode]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showIntro, setShowIntro] = useState(true);
  const [darkMode, setDarkMode] = useState(() => {
    const saved = localStorage.getItem('sandwip-dark-mode-v4');
    if (saved !== null) return saved === 'true';
    return false; // Default to Light Mode
  });

  // Dark Mode Toggle Effect
  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    localStorage.setItem('sandwip-dark-mode-v4', darkMode.toString());
  }, [darkMode]);

  // Auth & Profile Sync
  useEffect(() => {
    const timer = setTimeout(() => setShowIntro(false), 2500);
    const unsubscribeAuth = onAuthStateChanged(auth, async (u) => {
      setUser(u);
      if (u) {
        const userRef = doc(db, 'users', u.uid);
        try {
          const snap = await getDoc(userRef);
          if (!snap.exists()) {
            const newProfile: UserProfile = {
              uid: u.uid,
              email: u.email || '',
              displayName: u.displayName || 'নতুন ইউজার',
              photoURL: u.photoURL || '',
              blocked: false,
              role: u.email === 'shuvojahedurrahman15@gmail.com' ? 'admin' : 'user',
              isOnline: true,
              lastActive: serverTimestamp()
            };
            await setDoc(userRef, newProfile);
            setProfile(newProfile);
          } else {
            const data = snap.data() as UserProfile;
            setProfile(data);
            // Update online status
            await updateDoc(userRef, { isOnline: true, lastActive: serverTimestamp() });
          }
        } catch (err) {
          handleFirestoreError(err, OperationType.GET, `users/${u.uid}`);
        }
      } else {
        setProfile(null);
      }
      setLoading(false);
    });

    const unsubscribeConfig = onSnapshot(doc(db, 'config', 'global'), (snap) => {
      if (snap.exists()) {
        setConfig(snap.data() as AppConfig);
      }
    }, (err) => {
      handleFirestoreError(err, OperationType.GET, 'config/global');
    });

    const unsubscribeNotifs = onSnapshot(query(collection(db, 'notifications'), orderBy('timestamp', 'desc'), limit(10)), (snap) => {
      setNotifications(snap.docs.map(d => ({ id: d.id, ...d.data() } as AppNotification)));
    });

    return () => {
      clearTimeout(timer);
      unsubscribeAuth();
      unsubscribeConfig();
      unsubscribeNotifs();
    };
  }, []);

  // User Tracking (Heartbeat)
  useEffect(() => {
    if (!user) return;
    const interval = setInterval(async () => {
      await updateDoc(doc(db, 'users', user.uid), { lastActive: serverTimestamp(), isOnline: true });
    }, 60000); // Every minute
    return () => clearInterval(interval);
  }, [user]);

  const handleLogin = async () => {
    const provider = new GoogleAuthProvider();
    try {
      await signInWithPopup(auth, provider);
    } catch (err) {
      console.error("Login failed", err);
    }
  };

  const handleLogout = async () => {
    if (user) {
      await updateDoc(doc(db, 'users', user.uid), { isOnline: false, lastActive: serverTimestamp() });
    }
    signOut(auth);
  };

  if (loading) {
    return <IntroScreen />;
  }

  if (profile?.blocked) {
    return (
      <div className="min-h-screen bg-sandwip-bg flex items-center justify-center p-4 text-center dark:bg-dark-bg">
        <div>
          <UserX size={64} className="text-red-500 mx-auto mb-6" />
          <h1 className="text-3xl font-bold mb-4 dark:text-dark-text">অ্যাক্সেস ব্লক করা হয়েছে</h1>
          <p className="text-slate-500 dark:text-dark-muted">আপনার অ্যাকাউন্টটি অ্যাডমিনিস্ট্রেটর দ্বারা ব্লক করা হয়েছে।</p>
        </div>
      </div>
    );
  }

  return (
    <AnimatePresence mode="wait">
      {showIntro ? (
        <motion.div
          key="intro"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, scale: 1.1 }}
          className="fixed inset-0 z-[9999]"
        >
          <IntroScreen />
        </motion.div>
      ) : (
        <motion.div
          key="main-app"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.5 }}
          className="min-h-screen bg-sandwip-bg text-slate-800 font-sans flex flex-col transition-colors duration-300 dark:bg-dark-bg dark:text-dark-text"
        >
          {/* Header */}
          <header className="px-4 py-6 flex flex-col items-center gap-4">
            <div className="flex items-center justify-between w-full max-w-md">
              <div className="flex items-center gap-2">
                <div className="w-10 h-10 flex items-center justify-center">
                  <svg width="40" height="40" viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">
                    {/* Lighthouse Base */}
                    <path d="M10 34H30L28 30H12L10 34Z" fill="#3b82f6"/>
                    {/* Lighthouse Body */}
                    <path d="M14 30L17 12H23L26 30H14Z" fill="white"/>
                    <path d="M15.5 21H24.5" stroke="#3b82f6" strokeWidth="2"/>
                    <path d="M16.5 15H23.5" stroke="#3b82f6" strokeWidth="2"/>
                    <path d="M14.5 27H25.5" stroke="#3b82f6" strokeWidth="2"/>
                    {/* Lighthouse Top */}
                    <path d="M16 12H24V10H16V12Z" fill="#3b82f6"/>
                    <path d="M17 10L18 6H22L23 10H17Z" fill="#3b82f6"/>
                    <circle cx="20" cy="8" r="1.5" fill="#fbbf24"/>
                    {/* Light Beam */}
                    <path d="M20 8L35 4M20 8L35 12" stroke="#fbbf24" strokeWidth="1" strokeOpacity="0.4" strokeLinecap="round"/>
                    <path d="M20 8L5 4M20 8L5 12" stroke="#fbbf24" strokeWidth="1" strokeOpacity="0.4" strokeLinecap="round"/>
                  </svg>
                </div>
                <h1 className="text-2xl font-bold text-slate-800 dark:text-dark-text">আমার সন্দ্বীপ</h1>
              </div>
              <div className="flex items-center gap-2">
                <div className="relative">
                  <button 
                    onClick={() => setShowNotifications(!showNotifications)}
                    className="p-2 bg-white rounded-full shadow-sm relative transition-colors dark:bg-dark-card"
                  >
                    <Bell size={20} className="text-slate-600 dark:text-dark-text" />
                    {notifications.length > 0 && (
                      <span className="absolute top-0 right-0 w-3 h-3 bg-red-500 rounded-full border-2 border-white dark:border-dark-card" />
                    )}
                  </button>
                <AnimatePresence>
                  {showNotifications && (
                    <motion.div 
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 10 }}
                      className="absolute right-0 mt-2 w-72 bg-white rounded-2xl shadow-2xl border border-slate-100 z-[100] p-4 max-h-96 overflow-y-auto dark:bg-dark-card dark:border-dark-border"
                    >
                      <h3 className="font-bold mb-4 flex items-center gap-2 dark:text-dark-text">
                        <Megaphone size={16} className="text-sandwip-blue" /> জরুরি ঘোষণা
                      </h3>
                      <div className="space-y-4">
                        {notifications.length > 0 ? notifications.map(n => (
                          <div key={n.id} className="border-b border-slate-50 pb-2 last:border-0 dark:border-dark-border">
                            <p className="font-bold text-sm dark:text-dark-text">{n.title}</p>
                            <p className="text-xs text-slate-500 dark:text-dark-muted">{n.message}</p>
                          </div>
                        )) : <p className="text-xs text-slate-400 text-center py-4 dark:text-dark-muted">কোন ঘোষণা নেই</p>}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </div>

          {/* Search Bar */}
          <div className="w-full max-w-md relative">
              <input 
                type="text" 
                placeholder="কি খুঁজছেন? (যেমন: ডাক্তার, বোটের সময়)" 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-white rounded-xl py-3 pl-10 pr-4 shadow-sm focus:outline-none focus:ring-2 focus:ring-sandwip-blue/20 transition-colors dark:bg-dark-card dark:text-dark-text dark:placeholder-dark-muted"
              />
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-dark-muted" size={18} />
            </div>
          </header>

          {/* Main Content */}
          <main className="flex-1 overflow-y-auto px-4 pb-24">
            <AnimatePresence mode="wait">
              {isAdminMode ? (
                <AdminPanel 
                  key="admin" 
                  config={config} 
                  isAuthenticated={isAdminAuthenticated} 
                  onAuthenticate={(pass) => pass === 'Jahedur1*' && setIsAdminAuthenticated(true)} 
                  onClose={() => setIsAdminMode(false)}
                />
              ) : (
                <motion.div 
                  key={activeTab}
                  initial={{ opacity: 0, x: 10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -10 }}
                  className="max-w-md mx-auto"
                >
                  {activeTab === 'home' && <HomeScreen onNavigate={setActiveTab} />}
                  {activeTab === 'transport' && <TransportModule onBack={() => setActiveTab('home')} lowDataMode={lowDataMode} />}
                  {activeTab === 'emergency' && <EmergencyModule onBack={() => setActiveTab('home')} />}
                  {activeTab === 'market' && <MarketModule onBack={() => setActiveTab('home')} lowDataMode={lowDataMode} />}
                  {activeTab === 'blood' && <BloodModule onBack={() => setActiveTab('home')} user={user} />}
                  {activeTab === 'workers' && <WorkersModule onBack={() => setActiveTab('home')} user={user} />}
                  {activeTab === 'gallery' && <GalleryModule onBack={() => setActiveTab('home')} user={user} lowDataMode={lowDataMode} />}
                  {activeTab === 'profile' && <ProfileModule user={user} profile={profile} onLogout={handleLogout} onLogin={handleLogin} />}
                  {activeTab === 'settings' && <SettingsModule profile={profile} onToggleAdmin={() => setIsAdminMode(true)} darkMode={darkMode} onToggleDarkMode={() => setDarkMode(!darkMode)} lowDataMode={lowDataMode} onToggleLowData={() => setLowDataMode(!lowDataMode)} />}
                </motion.div>
              )}
            </AnimatePresence>
          </main>

          {/* Bottom Navigation */}
          {!isAdminMode && (
            <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-slate-100 flex justify-around items-center h-20 px-4 z-50 dark:bg-dark-card dark:border-dark-border">
              <button onClick={() => setActiveTab('home')} className={`flex flex-col items-center gap-1 ${activeTab === 'home' ? 'text-sandwip-blue' : 'text-slate-400 dark:text-dark-muted'}`}>
                <Home size={24} />
                <span className="text-xs font-bold">হোম</span>
              </button>
              <button onClick={() => setActiveTab('profile')} className={`flex flex-col items-center gap-1 ${activeTab === 'profile' ? 'text-sandwip-blue' : 'text-slate-400 dark:text-dark-muted'}`}>
                <User size={24} />
                <span className="text-xs font-bold">প্রোফাইল</span>
              </button>
              <button onClick={() => setActiveTab('settings')} className={`flex flex-col items-center gap-1 ${activeTab === 'settings' ? 'text-sandwip-blue' : 'text-slate-400 dark:text-dark-muted'}`}>
                <Settings size={24} />
                <span className="text-xs font-bold">সেটিংস</span>
              </button>
            </nav>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// --- Home Screen ---

function HomeScreen({ onNavigate }: { onNavigate: (t: string) => void }) {
  const menuItems = [
    { id: 'transport', label: 'যাতায়াত', color: 'bg-sandwip-blue', icon: <Ship size={40} className="text-white" /> },
    { id: 'emergency', label: 'জরুরি সেবা', color: 'bg-sandwip-red', icon: <Plus size={40} className="text-white" /> },
    { id: 'market', label: 'বাজার দর', color: 'bg-sandwip-green', icon: <ShoppingBag size={40} className="text-white" /> },
    { id: 'blood', label: 'রক্তদান', color: 'bg-sandwip-maroon', icon: <Droplet size={40} className="text-white" /> },
    { id: 'workers', label: 'নিয়োগ', color: 'bg-sandwip-orange', icon: <Wrench size={40} className="text-white" /> },
    { id: 'gallery', label: 'সন্দ্বীপ গ্যালারি', color: 'bg-sandwip-sky', icon: <Camera size={40} className="text-white" /> },
  ];

  return (
    <div className="grid grid-cols-2 gap-4 mt-4">
      {menuItems.map((item) => (
        <button 
          key={item.id}
          onClick={() => onNavigate(item.id)}
          className={`${item.color} rounded-2xl p-6 flex flex-col items-center justify-center gap-3 shadow-md active:scale-95 transition-transform`}
        >
          {item.icon}
          <span className="text-white font-bold text-lg">{item.label}</span>
        </button>
      ))}
    </div>
  );
}

// --- Modules ---

function TransportModule({ onBack, lowDataMode }: { onBack: () => void, lowDataMode: boolean }) {
  const [vessels, setVessels] = useState<Vessel[]>([]);
  const [activeRoute, setActiveRoute] = useState('কুমিরা-গুপ্তছড়া');
  const [filter, setFilter] = useState<'all' | 'ship' | 'speedboat'>('all');

  useEffect(() => {
    return onSnapshot(collection(db, 'vessels'), (snap) => {
      setVessels(snap.docs.map(d => ({ id: d.id, ...d.data() } as Vessel)));
    }, (err) => handleFirestoreError(err, OperationType.LIST, 'vessels'));
  }, []);

  const filtered = vessels.filter(v => {
    const routeMatch = `${v.departureGhat}-${v.arrivalGhat}` === activeRoute;
    const typeMatch = filter === 'all' || (filter === 'ship' && v.type === 'Ship') || (filter === 'speedboat' && v.type === 'Speedboat');
    return routeMatch && typeMatch;
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between mb-6">
        <button onClick={onBack} className="p-2 bg-white rounded-full shadow-sm dark:bg-dark-card"><ArrowLeft size={20} /></button>
        <h2 className="text-2xl font-bold flex-1 text-center dark:text-dark-text">যাতায়াত</h2>
        <div className="w-10" />
      </div>

      {/* Route Tabs */}
      <div className="flex gap-2 overflow-x-auto pb-2 border-b border-slate-200 mb-4 dark:border-dark-border no-scrollbar">
        {['কুমিরা-গুপ্তছড়া', 'গুপ্তছড়া-কুমিরা', 'সীতাকুণ্ড-হরিশপুর', 'হরিশপুর-সীতাকুণ্ড'].map(r => (
          <button 
            key={r}
            onClick={() => setActiveRoute(r)}
            className={`px-4 py-3 font-bold text-sm whitespace-nowrap transition-colors ${activeRoute === r ? 'text-sandwip-green border-b-2 border-sandwip-green' : 'text-slate-400 dark:text-dark-muted'}`}
          >
            {r}
          </button>
        ))}
      </div>

      {/* Filters */}
      <div className="flex gap-2 mb-4">
        {[
          { id: 'all', label: 'সব' },
          { id: 'ship', label: 'জাহাজ' },
          { id: 'speedboat', label: 'স্পিডবোট' }
        ].map(f => (
          <button 
            key={f.id}
            onClick={() => setFilter(f.id as any)}
            className={`px-4 py-1.5 rounded-full text-xs font-bold transition-colors ${filter === f.id ? 'bg-sandwip-blue text-white' : 'bg-white text-slate-500 border border-slate-100 dark:bg-dark-card dark:border-dark-border dark:text-dark-muted'}`}
          >
            {f.label}
          </button>
        ))}
      </div>

      <div className="space-y-4">
        {filtered.map(v => (
          <div key={v.id} className="bg-white rounded-2xl overflow-hidden shadow-sm dark:bg-dark-card border border-slate-50 dark:border-dark-border">
            <div className="p-4 flex items-center gap-4">
              <div className="w-16 h-16 bg-sandwip-bg rounded-xl flex items-center justify-center dark:bg-slate-800">
                {v.type === 'Ship' ? <Ship className="text-sandwip-blue" size={32} /> : <Zap className="text-sandwip-orange" size={32} />}
              </div>
              <div className="flex-1">
                <h3 className="font-bold text-lg dark:text-dark-text">{v.name} <span className="text-xs font-normal text-slate-400">({v.type === 'Ship' ? 'জাহাজ' : 'স্পিডবোট'})</span></h3>
                <p className="text-sm text-slate-500 dark:text-dark-muted">ছাড়ার সময়: <span className="font-bold text-slate-700 dark:text-dark-text">{v.departureTime}</span></p>
              </div>
              <div className="text-right">
                <p className="font-bold text-lg text-sandwip-blue dark:text-sandwip-sky">{v.fare} টাকা</p>
                <p className="text-[10px] text-slate-400 dark:text-dark-muted">জনপ্রতি ভাড়া</p>
              </div>
            </div>
            <div className={`py-2 px-4 text-center ${v.status === 'বাতিল' ? 'bg-red-500' : 'bg-sandwip-green'}`}>
              <span className="text-white font-bold text-sm flex items-center justify-center gap-2">
                <div className="w-2 h-2 bg-white rounded-full animate-pulse" />
                {v.status || 'সময়মতো ছাড়বে'}
              </span>
            </div>
          </div>
        ))}
        {filtered.length === 0 && (
          <div className="text-center py-12 bg-white rounded-3xl dark:bg-dark-card">
            <Ship size={48} className="mx-auto text-slate-200 mb-4" />
            <p className="text-slate-400">এই রুটে বর্তমানে কোন বোটের তথ্য নেই</p>
          </div>
        )}
      </div>
    </div>
  );
}

function EmergencyModule({ onBack }: { onBack: () => void }) {
  const [services, setServices] = useState<EmergencyService[]>([]);
  const [expanded, setExpanded] = useState<string | null>(null);

  useEffect(() => {
    return onSnapshot(collection(db, 'emergency'), (snap) => {
      setServices(snap.docs.map(d => ({ id: d.id, ...d.data() } as EmergencyService)));
    }, (err) => handleFirestoreError(err, OperationType.LIST, 'emergency'));
  }, []);

  const categories = ['Hospital', 'Police', 'Fire Service', 'Ambulance'];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between mb-6">
        <button onClick={onBack} className="p-2 bg-white rounded-full shadow-sm dark:bg-dark-card"><ArrowLeft size={20} /></button>
        <h2 className="text-2xl font-bold flex-1 text-center dark:text-dark-text">জরুরি সেবা</h2>
        <div className="w-10" />
      </div>

      <div className="space-y-3">
        {categories.map(cat => (
          <div key={cat} className="bg-white rounded-2xl overflow-hidden shadow-sm dark:bg-dark-card border border-slate-50 dark:border-dark-border">
            <button 
              onClick={() => setExpanded(expanded === cat ? null : cat)}
              className="w-full p-5 flex justify-between items-center font-bold text-lg dark:text-dark-text"
            >
              <div className="flex items-center gap-3">
                <div className={`p-2 rounded-lg ${cat === 'Hospital' ? 'bg-red-100 text-red-500' : cat === 'Police' ? 'bg-blue-100 text-blue-500' : cat === 'Fire Service' ? 'bg-orange-100 text-orange-500' : 'bg-green-100 text-green-500'}`}>
                  {cat === 'Hospital' ? <Plus size={20} /> : cat === 'Police' ? <Shield size={20} /> : cat === 'Fire Service' ? <Flame size={20} /> : <Truck size={20} />}
                </div>
                {cat === 'Hospital' ? 'হাসপাতাল' : cat === 'Police' ? 'থানা' : cat === 'Fire Service' ? 'ফায়ার সার্ভিস' : 'অ্যাম্বুলেন্স'}
              </div>
              <ChevronDown size={20} className={`transition-transform ${expanded === cat ? 'rotate-180' : ''} text-slate-400 dark:text-dark-muted`} />
            </button>
            {expanded === cat && (
              <div className="px-4 pb-4 space-y-3 bg-slate-50/50 dark:bg-slate-800/50 pt-2">
                {services.filter(s => s.category === cat).map(s => (
                  <div key={s.id} className="bg-white rounded-xl p-4 flex items-center gap-4 shadow-sm dark:bg-dark-card">
                    <div className="w-12 h-12 bg-sandwip-bg rounded-full flex items-center justify-center dark:bg-slate-700">
                      <User size={24} className="text-slate-400 dark:text-dark-muted" />
                    </div>
                    <div className="flex-1">
                      <h3 className="font-bold text-base dark:text-dark-text">{s.name}</h3>
                      <p className="text-xs text-slate-500 dark:text-dark-muted">{s.location}</p>
                    </div>
                    <a href={`tel:${s.phone}`} className="bg-sandwip-green text-white font-bold px-4 py-2 rounded-xl flex items-center gap-2 text-sm shadow-sm active:scale-95 transition-transform">
                      <Phone size={16} /> কল
                    </a>
                  </div>
                ))}
                {services.filter(s => s.category === cat).length === 0 && <p className="text-center py-4 text-xs text-slate-400">কোন তথ্য পাওয়া যায়নি</p>}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

function MarketModule({ onBack, lowDataMode }: { onBack: () => void, lowDataMode: boolean }) {
  const [prices, setPrices] = useState<MarketPrice[]>([]);

  useEffect(() => {
    return onSnapshot(collection(db, 'market'), (snap) => {
      setPrices(snap.docs.map(d => ({ id: d.id, ...d.data() } as MarketPrice)));
    }, (err) => handleFirestoreError(err, OperationType.LIST, 'market'));
  }, []);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between mb-6">
        <button onClick={onBack} className="p-2 bg-white rounded-full shadow-sm dark:bg-dark-card"><ArrowLeft size={20} /></button>
        <h2 className="text-2xl font-bold flex-1 text-center dark:text-dark-text">বাজার দর</h2>
        <div className="w-10" />
      </div>

      <div className="space-y-3">
        {prices.map(p => (
          <div key={p.id} className="bg-white rounded-2xl p-4 flex items-center gap-4 shadow-sm dark:bg-dark-card border border-slate-50 dark:border-dark-border">
            {!lowDataMode && (
              <div className="w-20 h-20 bg-sandwip-bg rounded-xl flex items-center justify-center overflow-hidden dark:bg-slate-800 shrink-0">
                {p.imageUrl ? (
                  <img src={p.imageUrl || undefined} alt={p.itemName} className="w-full h-full object-cover" />
                ) : (
                  <ShoppingBag className="text-slate-300 dark:text-dark-muted" size={32} />
                )}
              </div>
            )}
            <div className="flex-1">
              <div className="flex justify-between items-start mb-1">
                <h3 className="font-bold text-lg dark:text-dark-text">{p.itemName}</h3>
                <span className="text-sandwip-green font-bold text-lg">{p.price}৳ <span className="text-[10px] font-normal text-slate-400">/{p.unit}</span></span>
              </div>
              <div className="space-y-1">
                <p className="text-xs text-slate-500 dark:text-dark-muted flex items-center gap-1">
                  <MapPin size={10} /> {p.marketLocation || 'সন্দ্বীপ বাজার'}
                </p>
                {p.marketLocation && (
                  <p className="text-[10px] text-slate-400 italic">
                    এনাম নাহার মোড়: {p.price}৳ | শিবের হাট: {Number(p.price) + 2}৳
                  </p>
                )}
                <p className="text-[9px] text-slate-400 dark:text-dark-muted flex items-center gap-1 pt-1">
                  <Clock size={8} /> সর্বশেষ আপডেট: ২ ঘণ্টা আগে
                </p>
              </div>
            </div>
          </div>
        ))}
        {prices.length === 0 && (
          <div className="text-center py-12 bg-white rounded-3xl dark:bg-dark-card">
            <ShoppingBag size={48} className="mx-auto text-slate-200 mb-4" />
            <p className="text-slate-400">বর্তমানে কোন বাজার দর পাওয়া যায়নি</p>
          </div>
        )}
      </div>
    </div>
  );
}

function BloodModule({ onBack, user }: { onBack: () => void, user: FirebaseUser | null }) {
  const [donors, setDonors] = useState<PublicProfile[]>([]);
  const [isDonor, setIsDonor] = useState(false);
  const [showRegForm, setShowRegForm] = useState(false);
  const [regForm, setRegForm] = useState({ name: '', group: 'A+', phone: '', location: '' });

  useEffect(() => {
    const q = query(collection(db, 'public_profiles'), where('type', '==', 'donor'), where('status', '==', 'approved'));
    return onSnapshot(q, (snap) => {
      setDonors(snap.docs.map(d => ({ id: d.id, ...d.data() } as PublicProfile)));
    }, (err) => handleFirestoreError(err, OperationType.LIST, 'public_profiles'));
  }, []);

  useEffect(() => {
    if (!user) return;
    const q = query(collection(db, 'public_profiles'), where('uid', '==', user.uid), where('type', '==', 'donor'));
    return onSnapshot(q, (snap) => {
      setIsDonor(!snap.empty);
    });
  }, [user]);

  const register = async () => {
    if (!user) return;
    if (regForm.name && regForm.group && regForm.phone) {
      await addDoc(collection(db, 'public_profiles'), {
        uid: user.uid,
        name: regForm.name,
        bloodGroup: regForm.group,
        phone: regForm.phone,
        location: regForm.location || 'সন্দ্বীপ',
        type: 'donor',
        status: 'pending',
        timestamp: serverTimestamp()
      });
      setShowRegForm(false);
      alert("আপনার প্রোফাইলটি অ্যাডমিন অ্যাপ্রুভালের জন্য পাঠানো হয়েছে।");
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between mb-6">
        <button onClick={onBack} className="p-2 bg-white rounded-full shadow-sm dark:bg-dark-card"><ArrowLeft size={20} /></button>
        <h2 className="text-2xl font-bold flex-1 text-center dark:text-dark-text">রক্তদান</h2>
        {!isDonor && user && !showRegForm ? (
          <button onClick={() => setShowRegForm(true)} className="bg-sandwip-maroon text-white p-2 rounded-full shadow-lg">
            <Plus size={20} />
          </button>
        ) : <div className="w-10" />}
      </div>

      {showRegForm ? (
        <div className="bg-white p-6 rounded-3xl space-y-4 border border-slate-100 dark:bg-dark-card dark:border-dark-border">
          <h3 className="font-bold text-center dark:text-dark-text">রক্তদাতা হিসেবে যোগ দিন</h3>
          <input placeholder="আপনার নাম" value={regForm.name} onChange={e => setRegForm({...regForm, name: e.target.value})} className="w-full bg-white p-4 rounded-2xl border border-slate-100 dark:bg-slate-800 dark:text-dark-text dark:border-dark-border" />
          <select value={regForm.group} onChange={e => setRegForm({...regForm, group: e.target.value})} className="w-full bg-white p-4 rounded-2xl border border-slate-100 dark:bg-slate-800 dark:text-dark-text dark:border-dark-border">
            {BLOOD_GROUPS.map(g => <option key={g}>{g}</option>)}
          </select>
          <input placeholder="ফোন নম্বর" value={regForm.phone} onChange={e => setRegForm({...regForm, phone: e.target.value})} className="w-full bg-white p-4 rounded-2xl border border-slate-100 dark:bg-slate-800 dark:text-dark-text dark:border-dark-border" />
          <input placeholder="লোকেশন" value={regForm.location} onChange={e => setRegForm({...regForm, location: e.target.value})} className="w-full bg-white p-4 rounded-2xl border border-slate-100 dark:bg-slate-800 dark:text-dark-text dark:border-dark-border" />
          <div className="flex gap-2">
            <button onClick={register} className="flex-1 bg-sandwip-maroon text-white py-3 rounded-2xl font-bold">নিবন্ধন করুন</button>
            <button onClick={() => setShowRegForm(false)} className="flex-1 bg-white text-slate-500 border border-slate-100 py-3 rounded-2xl font-bold dark:bg-slate-800 dark:text-dark-muted dark:border-dark-border">বাতিল</button>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {donors.map(d => (
            <div key={d.id} className="bg-white rounded-2xl p-4 flex items-center justify-between shadow-sm dark:bg-dark-card">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-sandwip-maroon rounded-xl flex items-center justify-center text-white font-bold text-xl">
                  {d.bloodGroup}
                </div>
                <div>
                  <h3 className="font-bold dark:text-dark-text">{d.name}</h3>
                  <p className="text-xs text-slate-500 dark:text-dark-muted">{d.location}</p>
                </div>
              </div>
              <a href={`tel:${d.phone}`} className="bg-sandwip-green p-2 rounded-lg text-white"><Phone size={18} /></a>
            </div>
          ))}
          {donors.length === 0 && <p className="text-center py-12 text-slate-400 dark:text-dark-muted">কোন রক্তদাতা পাওয়া যায়নি</p>}
        </div>
      )}
    </div>
  );
}

function WorkersModule({ onBack, user }: { onBack: () => void, user: FirebaseUser | null }) {
  const [workers, setWorkers] = useState<PublicProfile[]>([]);
  const [isRegistered, setIsRegistered] = useState(false);
  const [showRegForm, setShowRegForm] = useState(false);
  const [regForm, setRegForm] = useState({ name: '', category: PROFESSIONS[0], phone: '', description: '' });

  useEffect(() => {
    const q = query(collection(db, 'public_profiles'), where('type', '==', 'professional'), where('status', '==', 'approved'));
    return onSnapshot(q, (snap) => {
      setWorkers(snap.docs.map(d => ({ id: d.id, ...d.data() } as PublicProfile)));
    }, (err) => handleFirestoreError(err, OperationType.LIST, 'public_profiles'));
  }, []);

  useEffect(() => {
    if (!user) return;
    const q = query(collection(db, 'public_profiles'), where('uid', '==', user.uid), where('type', '==', 'professional'));
    return onSnapshot(q, (snap) => {
      setIsRegistered(!snap.empty);
    });
  }, [user]);

  const register = async () => {
    if (!user) return;
    if (regForm.name && regForm.category && regForm.phone) {
      await addDoc(collection(db, 'public_profiles'), {
        uid: user.uid,
        name: regForm.name,
        category: regForm.category,
        phone: regForm.phone,
        description: regForm.description || '',
        type: 'professional',
        status: 'pending',
        timestamp: serverTimestamp()
      });
      setShowRegForm(false);
      alert("আপনার প্রোফাইলটি অ্যাডমিন অ্যাপ্রুভালের জন্য পাঠানো হয়েছে।");
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between mb-6">
        <button onClick={onBack} className="p-2 bg-white rounded-full shadow-sm dark:bg-dark-card"><ArrowLeft size={20} /></button>
        <h2 className="text-2xl font-bold flex-1 text-center dark:text-dark-text">নিয়োগ</h2>
        {!isRegistered && user && !showRegForm ? (
          <button onClick={() => setShowRegForm(true)} className="bg-sandwip-orange text-white p-2 rounded-full shadow-lg">
            <Plus size={20} />
          </button>
        ) : <div className="w-10" />}
      </div>

      {showRegForm ? (
        <div className="bg-white p-6 rounded-3xl space-y-4 border border-slate-100 dark:bg-dark-card dark:border-dark-border">
          <h3 className="font-bold text-center dark:text-dark-text">পেশাজীবী হিসেবে যোগ দিন</h3>
          <input placeholder="আপনার নাম" value={regForm.name} onChange={e => setRegForm({...regForm, name: e.target.value})} className="w-full bg-white p-4 rounded-2xl border border-slate-100 dark:bg-slate-800 dark:text-dark-text dark:border-dark-border" />
          <select value={regForm.category} onChange={e => setRegForm({...regForm, category: e.target.value})} className="w-full bg-white p-4 rounded-2xl border border-slate-100 dark:bg-slate-800 dark:text-dark-text dark:border-dark-border">
            {PROFESSIONS.map(p => <option key={p}>{p}</option>)}
          </select>
          <input placeholder="ফোন নম্বর" value={regForm.phone} onChange={e => setRegForm({...regForm, phone: e.target.value})} className="w-full bg-white p-4 rounded-2xl border border-slate-100 dark:bg-slate-800 dark:text-dark-text dark:border-dark-border" />
          <textarea placeholder="আপনার সম্পর্কে কিছু লিখুন" value={regForm.description} onChange={e => setRegForm({...regForm, description: e.target.value})} className="w-full bg-white p-4 rounded-2xl h-24 border border-slate-100 dark:bg-slate-800 dark:text-dark-text dark:border-dark-border" />
          <div className="flex gap-2">
            <button onClick={register} className="flex-1 bg-sandwip-orange text-white py-3 rounded-2xl font-bold">নিবন্ধন করুন</button>
            <button onClick={() => setShowRegForm(false)} className="flex-1 bg-white text-slate-500 border border-slate-100 py-3 rounded-2xl font-bold dark:bg-slate-800 dark:text-dark-muted dark:border-dark-border">বাতিল</button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {workers.map(w => (
            <div key={w.id} className="bg-white rounded-2xl p-4 shadow-sm dark:bg-dark-card">
              <h3 className="font-bold text-lg dark:text-dark-text">{w.name}</h3>
              <p className="text-xs text-sandwip-orange font-bold uppercase">{w.category}</p>
              <p className="text-sm text-slate-500 mt-2 dark:text-dark-muted">{w.description}</p>
              <div className="mt-4 flex gap-2">
                <a href={`tel:${w.phone}`} className="flex-1 bg-sandwip-orange text-white py-2 rounded-xl text-center font-bold text-sm">কল করুন</a>
              </div>
            </div>
          ))}
          {workers.length === 0 && <p className="text-center py-12 text-slate-400 dark:text-dark-muted">কোন কর্মী পাওয়া যায়নি</p>}
        </div>
      )}
    </div>
  );
}

function GalleryModule({ onBack, user, lowDataMode }: { onBack: () => void, user: FirebaseUser | null, lowDataMode: boolean }) {
  const [images, setImages] = useState<GalleryImage[]>([]);
  const [showUploadForm, setShowUploadForm] = useState(false);
  const [uploadForm, setUploadForm] = useState({ url: '', caption: '' });

  useEffect(() => {
    const q = query(collection(db, 'gallery'), where('status', '==', 'approved'));
    return onSnapshot(q, (snap) => {
      setImages(snap.docs.map(d => ({ id: d.id, ...d.data() } as GalleryImage)));
    }, (err) => handleFirestoreError(err, OperationType.LIST, 'gallery'));
  }, []);

  const upload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!user || !e.target.files?.[0]) return;
    try {
      const base64 = await compressImage(e.target.files[0], 1024, 0.6);
      setUploadForm({ ...uploadForm, url: base64 });
    } catch (err) {
      console.error("Image upload failed", err);
      alert("ছবি আপলোড করতে সমস্যা হয়েছে।");
    }
  };

  const handleUploadSubmit = async () => {
    if (!user) return;
    if (uploadForm.url && uploadForm.caption) {
      await addDoc(collection(db, 'gallery'), {
        url: uploadForm.url,
        caption: uploadForm.caption,
        uploadedBy: user.uid,
        status: 'pending',
        timestamp: serverTimestamp()
      });
      setShowUploadForm(false);
      setUploadForm({ url: '', caption: '' });
      alert("আপনার ছবিটি অ্যাডমিন অ্যাপ্রুভালের জন্য পাঠানো হয়েছে।");
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between mb-6">
        <button onClick={onBack} className="p-2 bg-white rounded-full shadow-sm dark:bg-dark-card"><ArrowLeft size={20} /></button>
        <h2 className="text-2xl font-bold flex-1 text-center dark:text-dark-text">সন্দীপ গ্যালারি</h2>
        {user && !showUploadForm ? (
          <button onClick={() => setShowUploadForm(true)} className="bg-sandwip-sky text-white p-2 rounded-full shadow-lg">
            <Plus size={20} />
          </button>
        ) : <div className="w-10" />}
      </div>

      {showUploadForm ? (
        <div className="bg-white p-6 rounded-3xl space-y-4 border border-slate-100 dark:bg-dark-card dark:border-dark-border">
          <h3 className="font-bold text-center dark:text-dark-text">ছবি আপলোড করুন</h3>
          <div className="flex flex-col items-center gap-4">
            {uploadForm.url ? (
              <div className="relative w-full aspect-video rounded-2xl overflow-hidden">
                <img src={uploadForm.url} className="w-full h-full object-cover" />
                <button onClick={() => setUploadForm({...uploadForm, url: ''})} className="absolute top-2 right-2 bg-red-500 text-white p-1 rounded-full"><X size={16} /></button>
              </div>
            ) : (
              <label className="w-full aspect-video border-2 border-dashed border-slate-200 rounded-2xl flex flex-col items-center justify-center gap-2 cursor-pointer hover:bg-slate-50 transition-colors dark:border-dark-border dark:hover:bg-slate-800">
                <Camera size={32} className="text-slate-400 dark:text-dark-muted" />
                <span className="text-sm text-slate-500 dark:text-dark-muted">গ্যালারি থেকে ছবি সিলেক্ট করুন</span>
                <input type="file" accept="image/*" onChange={upload} className="hidden" />
              </label>
            )}
          </div>
          <input placeholder="ক্যাপশন" value={uploadForm.caption} onChange={e => setUploadForm({...uploadForm, caption: e.target.value})} className="w-full bg-white p-4 rounded-2xl border border-slate-100 dark:bg-slate-800 dark:text-dark-text dark:border-dark-border" />
          <div className="flex gap-2">
            <button onClick={handleUploadSubmit} disabled={!uploadForm.url} className={`flex-1 ${uploadForm.url ? 'bg-sandwip-sky' : 'bg-slate-300'} text-white py-3 rounded-2xl font-bold`}>আপলোড করুন</button>
            <button onClick={() => setShowUploadForm(false)} className="flex-1 bg-white text-slate-500 border border-slate-100 py-3 rounded-2xl font-bold dark:bg-slate-800 dark:text-dark-muted dark:border-dark-border">বাতিল</button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4">
          {images.map(img => (
            <div key={img.id} className="aspect-square rounded-2xl overflow-hidden shadow-sm relative group dark:bg-dark-card bg-slate-100 dark:bg-slate-800">
              {!lowDataMode ? (
                <img src={img.url || undefined} alt={img.caption} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center p-4 text-center">
                  <p className="text-[10px] text-slate-400 font-bold">{img.caption}</p>
                </div>
              )}
              <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity p-2 flex items-end">
                <p className="text-[10px] text-white line-clamp-2">{img.caption}</p>
              </div>
            </div>
          ))}
          {images.length === 0 && <p className="text-center py-12 text-slate-400 col-span-2 dark:text-dark-muted">কোন ছবি পাওয়া যায়নি</p>}
        </div>
      )}
    </div>
  );
}

function ProfileModule({ user, profile, onLogout, onLogin }: { user: FirebaseUser | null, profile: UserProfile | null, onLogout: () => void, onLogin: () => void }) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(profile?.displayName || '');
  const [photo, setPhoto] = useState(profile?.photoURL || '');

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!user || !e.target.files?.[0]) return;
    try {
      const base64 = await compressImage(e.target.files[0], 400, 0.7);
      setPhoto(base64);
    } catch (err) {
      console.error("Profile photo upload failed", err);
    }
  };

  const save = async () => {
    if (!user) return;
    try {
      // Update Firestore (no strict length limit for strings in documents up to 1MB)
      await updateDoc(doc(db, 'users', user.uid), { displayName: name, photoURL: photo });
      
      // Update Firebase Auth Profile (strict 2048 char limit for photoURL)
      const authUpdate: { displayName?: string, photoURL?: string } = { displayName: name };
      if (photo && photo.length < 2000) {
        authUpdate.photoURL = photo;
      }
      await updateProfile(user, authUpdate);
      
      setEditing(false);
    } catch (err) {
      console.error("Profile update failed", err);
      alert("প্রোফাইল আপডেট করতে সমস্যা হয়েছে।");
    }
  };

  return (
    <div className="space-y-6 pt-4">
      <h2 className="text-2xl font-bold text-center dark:text-dark-text">প্রোফাইল</h2>
      {user ? (
        <div className="bg-white rounded-3xl p-8 flex flex-col items-center gap-4 shadow-sm dark:bg-dark-card">
          <div className="relative">
            <img src={photo || user.photoURL || undefined} className="w-24 h-24 rounded-full border-4 border-sandwip-blue/10 object-cover dark:border-dark-border" referrerPolicy="no-referrer" />
            {editing && (
              <label className="absolute bottom-0 right-0 bg-sandwip-blue text-white p-2 rounded-full shadow-lg cursor-pointer">
                <Camera size={16} />
                <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
              </label>
            )}
          </div>
          {editing ? (
            <div className="w-full space-y-4">
              <input value={name} onChange={e => setName(e.target.value)} className="w-full bg-white border border-slate-100 p-3 rounded-xl text-center font-bold dark:bg-slate-800 dark:text-dark-text dark:border-dark-border" placeholder="আপনার নাম" />
              <div className="flex gap-2">
                <button onClick={save} className="flex-1 bg-sandwip-green text-white py-2 rounded-xl font-bold">সেভ</button>
                <button onClick={() => setEditing(false)} className="flex-1 bg-white text-slate-500 border border-slate-100 py-2 rounded-xl font-bold dark:bg-slate-800 dark:text-dark-muted dark:border-dark-border">বাতিল</button>
              </div>
            </div>
          ) : (
            <div className="text-center">
              <h3 className="text-xl font-bold dark:text-dark-text">{profile?.displayName || user.displayName}</h3>
              <p className="text-slate-500 dark:text-dark-muted">{user.email}</p>
              <button onClick={() => setEditing(true)} className="mt-4 text-sandwip-blue font-bold text-sm">প্রোফাইল এডিট করুন</button>
            </div>
          )}
          <button onClick={onLogout} className="mt-4 w-full bg-white text-red-500 border border-slate-100 font-bold py-3 rounded-2xl dark:bg-slate-800 dark:border-dark-border">লগআউট</button>
        </div>
      ) : (
        <div className="bg-white rounded-3xl p-8 text-center shadow-sm dark:bg-dark-card">
          <p className="text-slate-500 mb-6 dark:text-dark-muted">প্রোফাইল দেখতে লগইন করুন</p>
          <button onClick={onLogin} className="w-full bg-sandwip-blue text-white font-bold py-3 rounded-2xl">গুগল দিয়ে লগইন</button>
        </div>
      )}
    </div>
  );
}

function SettingsModule({ profile, onToggleAdmin, darkMode, onToggleDarkMode, lowDataMode, onToggleLowData }: { profile: UserProfile | null, onToggleAdmin: () => void, darkMode: boolean, onToggleDarkMode: () => void, lowDataMode: boolean, onToggleLowData: () => void }) {
  return (
    <div className="space-y-6 pt-4">
      <h2 className="text-2xl font-bold text-center dark:text-dark-text">সেটিংস</h2>
      <div className="bg-white rounded-3xl overflow-hidden shadow-sm dark:bg-dark-card">
        <div className="p-4 border-b border-slate-50 flex justify-between items-center dark:border-dark-border">
          <div className="flex items-center gap-3">
            <Moon size={18} className="text-slate-400" />
            <span className="dark:text-dark-text font-bold">ডার্ক মোড</span>
          </div>
          <button onClick={onToggleDarkMode} className={`w-12 h-6 rounded-full relative transition-colors ${darkMode ? 'bg-sandwip-blue' : 'bg-slate-200 dark:bg-slate-700'}`}>
            <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all ${darkMode ? 'left-7' : 'left-1'}`} />
          </button>
        </div>
        <div className="p-4 border-b border-slate-50 flex justify-between items-center dark:border-dark-border">
          <div className="flex items-center gap-3">
            <Zap size={18} className="text-slate-400" />
            <span className="dark:text-dark-text font-bold">লো-ডেটা মোড</span>
          </div>
          <button onClick={onToggleLowData} className={`w-12 h-6 rounded-full relative transition-colors ${lowDataMode ? 'bg-sandwip-green' : 'bg-slate-200 dark:bg-slate-700'}`}>
            <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all ${lowDataMode ? 'left-7' : 'left-1'}`} />
          </button>
        </div>
        <div className="p-4 border-b border-slate-50 flex justify-between items-center dark:border-dark-border">
          <div className="flex items-center gap-3">
            <Globe size={18} className="text-slate-400" />
            <span className="dark:text-dark-text font-bold">ভাষা</span>
          </div>
          <span className="text-sandwip-blue font-bold">বাংলা</span>
        </div>
        {profile?.role === 'admin' && (
          <button onClick={onToggleAdmin} className="w-full p-4 text-left text-sandwip-blue font-bold flex items-center gap-3 hover:bg-slate-50 transition-colors dark:hover:bg-slate-800">
            <Shield size={18} /> অ্যাডমিন প্যানেল
          </button>
        )}
      </div>
    </div>
  );
}

// --- Admin Panel ---

function AdminPanel({ config, isAuthenticated, onAuthenticate, onClose }: { config: AppConfig | null, isAuthenticated: boolean, onAuthenticate: (pass: string) => void, onClose: () => void }) {
  const [password, setPassword] = useState('');
  const [activeAdminTab, setActiveAdminTab] = useState('tracking');

  if (!isAuthenticated) {
    return (
      <div className="h-full flex items-center justify-center p-4 bg-sandwip-bg dark:bg-dark-bg">
        <div className="w-full max-w-sm bg-white rounded-3xl p-8 text-center shadow-xl dark:bg-dark-card">
          <Lock size={48} className="text-sandwip-blue mx-auto mb-6" />
          <h2 className="text-xl font-bold mb-6 dark:text-dark-text">অ্যাডমিন ভেরিফিকেশন</h2>
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="পাসওয়ার্ড দিন" className="w-full bg-white border border-slate-100 rounded-2xl py-3 px-4 mb-4 dark:bg-slate-800 dark:border-dark-border dark:text-dark-text" />
          <div className="flex gap-2">
            <button onClick={() => onAuthenticate(password)} className="flex-1 bg-sandwip-blue text-white font-bold py-3 rounded-2xl">আনলক</button>
            <button onClick={onClose} className="flex-1 bg-white text-slate-500 border border-slate-100 font-bold py-3 rounded-2xl dark:bg-slate-800 dark:text-dark-muted dark:border-dark-border">বন্ধ করুন</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col bg-sandwip-bg dark:bg-dark-bg">
      <div className="flex border-b border-slate-100 overflow-x-auto bg-white dark:bg-dark-card dark:border-dark-border">
        {[
          { id: 'tracking', label: 'ইউজার ট্র্যাকিং' },
          { id: 'approvals', label: 'অনুমোদন' },
          { id: 'notifs', label: 'ঘোষণা' },
          { id: 'vessels', label: 'যাতায়াত' },
          { id: 'market', label: 'বাজার দর' },
          { id: 'emergency', label: 'জরুরি' }
        ].map(t => (
          <button key={t.id} onClick={() => setActiveAdminTab(t.id)} className={`px-6 py-4 text-xs font-bold uppercase tracking-widest whitespace-nowrap transition-all ${activeAdminTab === t.id ? 'text-sandwip-blue border-b-2 border-sandwip-blue' : 'text-slate-400 dark:text-dark-muted'}`}>
            {t.label}
          </button>
        ))}
      </div>
      <div className="flex-1 overflow-y-auto p-6 pb-24">
        <button onClick={onClose} className="mb-6 flex items-center gap-2 text-slate-400 font-bold dark:text-dark-muted"><ArrowLeft size={16} /> প্যানেল বন্ধ করুন</button>
        {activeAdminTab === 'tracking' && <AdminTracking />}
        {activeAdminTab === 'approvals' && <AdminApprovals />}
        {activeAdminTab === 'notifs' && <AdminNotifications />}
        {activeAdminTab === 'vessels' && <AdminVessels />}
        {activeAdminTab === 'market' && <AdminMarket />}
        {activeAdminTab === 'emergency' && <AdminEmergency />}
      </div>
    </div>
  );
}

function AdminTracking() {
  const [users, setUsers] = useState<UserProfile[]>([]);
  useEffect(() => {
    return onSnapshot(collection(db, 'users'), (snap) => {
      setUsers(snap.docs.map(d => d.data() as UserProfile));
    });
  }, []);

  return (
    <div className="space-y-4">
      <h3 className="font-bold text-lg mb-4 dark:text-dark-text">বর্তমানে লগইন করা ইউজার ({users.filter(u => u.isOnline).length})</h3>
      <div className="grid gap-3">
        {users.map(u => (
          <div key={u.uid} className="bg-white p-4 rounded-2xl flex items-center justify-between shadow-sm border border-slate-50 dark:bg-dark-card dark:border-dark-border">
            <div className="flex items-center gap-3">
              <div className="relative">
                <img src={u.photoURL || undefined} className="w-10 h-10 rounded-full object-cover" referrerPolicy="no-referrer" />
                <div className={`absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-white dark:border-dark-card ${u.isOnline ? 'bg-emerald-500' : 'bg-slate-300 dark:bg-slate-700'}`} />
              </div>
              <div>
                <p className="font-bold text-sm dark:text-dark-text">{u.displayName}</p>
                <p className="text-[10px] text-slate-400 dark:text-dark-muted">{u.email}</p>
              </div>
            </div>
            <div className="text-right">
              <p className={`text-[10px] font-bold uppercase ${u.isOnline ? 'text-emerald-500' : 'text-slate-400 dark:text-dark-muted'}`}>
                {u.isOnline ? 'অনলাইন' : 'অফলাইন'}
              </p>
              <p className="text-[8px] text-slate-300 dark:text-dark-muted">শেষ সক্রিয়: {u.lastActive?.toDate().toLocaleTimeString()}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function AdminApprovals() {
  const [pendingProfiles, setPendingProfiles] = useState<PublicProfile[]>([]);
  const [pendingGallery, setPendingGallery] = useState<GalleryImage[]>([]);

  useEffect(() => {
    const q1 = query(collection(db, 'public_profiles'), where('status', '==', 'pending'));
    const q2 = query(collection(db, 'gallery'), where('status', '==', 'pending'));
    const unsub1 = onSnapshot(q1, (snap) => setPendingProfiles(snap.docs.map(d => ({ id: d.id, ...d.data() } as PublicProfile))));
    const unsub2 = onSnapshot(q2, (snap) => setPendingGallery(snap.docs.map(d => ({ id: d.id, ...d.data() } as GalleryImage))));
    return () => { unsub1(); unsub2(); };
  }, []);

  const approveProfile = async (id: string) => await updateDoc(doc(db, 'public_profiles', id), { status: 'approved' });
  const rejectProfile = async (id: string) => await deleteDoc(doc(db, 'public_profiles', id));
  const approveGallery = async (id: string) => await updateDoc(doc(db, 'gallery', id), { status: 'approved' });
  const rejectGallery = async (id: string) => await deleteDoc(doc(db, 'gallery', id));

  return (
    <div className="space-y-8">
      <section>
        <h3 className="font-bold text-lg mb-4 text-sandwip-blue uppercase tracking-widest">প্রোফাইল অনুমোদন ({pendingProfiles.length})</h3>
        <div className="space-y-3">
          {pendingProfiles.map(p => (
            <div key={p.id} className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100 dark:bg-dark-card dark:border-dark-border">
              <div className="flex justify-between items-start mb-2">
                <div>
                  <p className="font-bold dark:text-dark-text">{p.name}</p>
                  <p className="text-xs text-sandwip-blue font-bold uppercase">{p.type === 'donor' ? `রক্তদাতা (${p.bloodGroup})` : p.category}</p>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => approveProfile(p.id)} className="p-2 bg-emerald-500 text-white rounded-lg"><Check size={16} /></button>
                  <button onClick={() => rejectProfile(p.id)} className="p-2 bg-red-500 text-white rounded-lg"><X size={16} /></button>
                </div>
              </div>
              <p className="text-xs text-slate-500 dark:text-dark-muted">{p.description}</p>
              <p className="text-[10px] text-slate-400 mt-2 dark:text-dark-muted">ফোন: {p.phone}</p>
            </div>
          ))}
        </div>
      </section>

      <section>
        <h3 className="font-bold text-lg mb-4 text-sandwip-sky uppercase tracking-widest">গ্যালারি অনুমোদন ({pendingGallery.length})</h3>
        <div className="grid grid-cols-2 gap-4">
          {pendingGallery.map(img => (
            <div key={img.id} className="bg-white p-2 rounded-2xl shadow-sm border border-slate-100 dark:bg-dark-card dark:border-dark-border">
              <img src={img.url || undefined} className="w-full aspect-square object-cover rounded-xl mb-2" />
              <div className="flex gap-2">
                <button onClick={() => approveGallery(img.id)} className="flex-1 bg-emerald-500 text-white py-2 rounded-xl"><Check size={16} className="mx-auto" /></button>
                <button onClick={() => rejectGallery(img.id)} className="flex-1 bg-red-500 text-white py-2 rounded-xl"><X size={16} className="mx-auto" /></button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

function AdminNotifications() {
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [notifs, setNotifs] = useState<AppNotification[]>([]);

  useEffect(() => {
    return onSnapshot(query(collection(db, 'notifications'), orderBy('timestamp', 'desc')), (snap) => {
      setNotifs(snap.docs.map(d => ({ id: d.id, ...d.data() } as AppNotification)));
    });
  }, []);

  const send = async () => {
    if (title && message) {
      await addDoc(collection(db, 'notifications'), { title, message, timestamp: serverTimestamp() });
      setTitle('');
      setMessage('');
      alert("ঘোষণা পাঠানো হয়েছে!");
    }
  };

  const deleteNotif = async (id: string) => {
    if (confirm("আপনি কি নিশ্চিতভাবে এই ঘোষণাটি ডিলিট করতে চান?")) {
      await deleteDoc(doc(db, 'notifications', id));
    }
  };

  return (
    <div className="space-y-8">
      <div className="bg-white p-6 rounded-3xl space-y-4 border border-slate-100 dark:bg-dark-card dark:border-dark-border">
        <h3 className="font-bold text-lg mb-4 dark:text-dark-text">জরুরি ঘোষণা পাঠান</h3>
        <input value={title} onChange={e => setTitle(e.target.value)} placeholder="শিরোনাম" className="w-full bg-slate-50 p-4 rounded-2xl dark:bg-slate-800 dark:text-dark-text" />
        <textarea value={message} onChange={e => setMessage(e.target.value)} placeholder="বার্তা" className="w-full h-32 bg-slate-50 p-4 rounded-2xl dark:bg-slate-800 dark:text-dark-text" />
        <button onClick={send} className="w-full bg-sandwip-blue text-white font-bold py-4 rounded-2xl shadow-lg shadow-sandwip-blue/20 flex items-center justify-center gap-2">
          <Send size={20} /> ঘোষণা পাঠান
        </button>
      </div>

      <div className="space-y-4">
        <h3 className="font-bold text-lg dark:text-dark-text">পূর্ববর্তী ঘোষণা সমূহ</h3>
        <div className="grid gap-4">
          {notifs.map(n => (
            <div key={n.id} className="bg-white p-5 rounded-2xl flex justify-between items-start border border-slate-100 dark:bg-dark-card dark:border-dark-border">
              <div>
                <p className="font-bold dark:text-dark-text">{n.title}</p>
                <p className="text-sm text-slate-500 line-clamp-2 dark:text-dark-muted">{n.message}</p>
              </div>
              <button onClick={() => deleteNotif(n.id)} className="text-red-500 p-2"><Trash2 size={20} /></button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function AdminVessels() {
  const [vessels, setVessels] = useState<Vessel[]>([]);
  const [form, setForm] = useState<Partial<Vessel>>({ type: 'Speedboat', departureGhat: GHATS[0], arrivalGhat: GHATS[2], fare: 200, status: 'সময়মতো ছাড়বে' });

  useEffect(() => {
    return onSnapshot(collection(db, 'vessels'), (snap) => setVessels(snap.docs.map(d => ({ id: d.id, ...d.data() } as Vessel))));
  }, []);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files?.[0]) return;
    try {
      const base64 = await compressImage(e.target.files[0], 800, 0.7);
      setForm({ ...form, imageUrl: base64 });
    } catch (err) {
      console.error("Image upload failed", err);
    }
  };

  const add = async () => {
    if (form.name && form.departureTime) {
      await addDoc(collection(db, 'vessels'), { ...form, lastUpdated: serverTimestamp() });
      setForm({ ...form, name: '', departureTime: '', imageUrl: '' });
    }
  };

  return (
    <div className="space-y-8">
      <div className="bg-white p-6 rounded-3xl grid grid-cols-2 gap-4 border border-slate-100 dark:bg-dark-card dark:border-dark-border">
        <input placeholder="যানের নাম" value={form.name || ''} onChange={e => setForm({...form, name: e.target.value})} className="bg-slate-50 border border-slate-100 p-4 rounded-2xl dark:bg-slate-800 dark:border-dark-border dark:text-dark-text" />
        <select value={form.type} onChange={e => setForm({...form, type: e.target.value as any})} className="bg-slate-50 border border-slate-100 p-4 rounded-2xl dark:bg-slate-800 dark:border-dark-border dark:text-dark-text">
          <option>Speedboat</option><option>Cargo Boat</option><option>Ferry</option><option>Ship</option>
        </select>
        <select value={form.departureGhat} onChange={e => setForm({...form, departureGhat: e.target.value})} className="bg-slate-50 border border-slate-100 p-4 rounded-2xl dark:bg-slate-800 dark:border-dark-border dark:text-dark-text">
          {GHATS.map(g => <option key={g}>{g}</option>)}
        </select>
        <select value={form.arrivalGhat} onChange={e => setForm({...form, arrivalGhat: e.target.value})} className="bg-slate-50 border border-slate-100 p-4 rounded-2xl dark:bg-slate-800 dark:border-dark-border dark:text-dark-text">
          {GHATS.map(g => <option key={g}>{g}</option>)}
        </select>
        <input placeholder="ছাড়ার সময়" value={form.departureTime || ''} onChange={e => setForm({...form, departureTime: e.target.value})} className="bg-slate-50 border border-slate-100 p-4 rounded-2xl dark:bg-slate-800 dark:border-dark-border dark:text-dark-text" />
        <input type="number" placeholder="ভাড়া" value={form.fare || ''} onChange={e => setForm({...form, fare: Number(e.target.value)})} className="bg-slate-50 border border-slate-100 p-4 rounded-2xl dark:bg-slate-800 dark:border-dark-border dark:text-dark-text" />
        <div className="col-span-2">
          <label className="block text-xs font-bold text-slate-400 mb-2 uppercase dark:text-dark-muted">যানের ছবি</label>
          <div className="flex items-center gap-4">
            {form.imageUrl && <img src={form.imageUrl} className="w-16 h-16 rounded-xl object-cover" />}
            <label className="flex-1 bg-slate-50 border border-dashed border-slate-200 p-4 rounded-2xl text-center cursor-pointer hover:bg-slate-100 transition-colors dark:bg-slate-800 dark:border-dark-border dark:hover:bg-slate-700">
              <span className="text-sm text-slate-500 dark:text-dark-muted">{form.imageUrl ? 'ছবি পরিবর্তন করুন' : 'ছবি সিলেক্ট করুন'}</span>
              <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
            </label>
          </div>
        </div>
        <input placeholder="অবস্থা" value={form.status || ''} onChange={e => setForm({...form, status: e.target.value})} className="bg-slate-50 border border-slate-100 p-4 rounded-2xl col-span-2 dark:bg-slate-800 dark:border-dark-border dark:text-dark-text" />
        <button onClick={add} className="col-span-2 bg-sandwip-blue text-white py-4 rounded-2xl font-bold">যোগ করুন</button>
      </div>
      <div className="grid gap-4">
        {vessels.map(v => (
          <div key={v.id} className="bg-white p-5 rounded-2xl flex justify-between items-center border border-slate-100 dark:bg-dark-card dark:border-dark-border">
            <div>
              <p className="font-bold dark:text-dark-text">{v.name} ({v.type})</p>
              <p className="text-xs text-slate-500 dark:text-dark-muted">{v.departureGhat} → {v.arrivalGhat} • {v.departureTime}</p>
            </div>
            <button onClick={async () => await deleteDoc(doc(db, 'vessels', v.id))} className="text-red-500 p-2"><Trash2 size={20} /></button>
          </div>
        ))}
      </div>
    </div>
  );
}

function AdminMarket() {
  const [prices, setPrices] = useState<MarketPrice[]>([]);
  const [form, setForm] = useState<Partial<MarketPrice>>({ category: 'Vegetable', unit: 'কেজি' });

  useEffect(() => {
    return onSnapshot(collection(db, 'market'), (snap) => setPrices(snap.docs.map(d => ({ id: d.id, ...d.data() } as MarketPrice))));
  }, []);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files?.[0]) return;
    try {
      const base64 = await compressImage(e.target.files[0], 800, 0.7);
      setForm({ ...form, imageUrl: base64 });
    } catch (err) {
      console.error("Image upload failed", err);
    }
  };

  const add = async () => {
    if (form.itemName && form.price) {
      await addDoc(collection(db, 'market'), { ...form, lastUpdated: serverTimestamp() });
      setForm({ ...form, itemName: '', price: '', imageUrl: '' });
    }
  };

  return (
    <div className="space-y-8">
      <div className="bg-white p-6 rounded-3xl grid grid-cols-2 gap-4 border border-slate-100 dark:bg-dark-card dark:border-dark-border">
        <input placeholder="পণ্যের নাম" value={form.itemName || ''} onChange={e => setForm({...form, itemName: e.target.value})} className="bg-slate-50 border border-slate-100 p-4 rounded-2xl dark:bg-slate-800 dark:border-dark-border dark:text-dark-text" />
        <input placeholder="দাম" value={form.price || ''} onChange={e => setForm({...form, price: e.target.value})} className="bg-slate-50 border border-slate-100 p-4 rounded-2xl dark:bg-slate-800 dark:border-dark-border dark:text-dark-text" />
        <select value={form.category} onChange={e => setForm({...form, category: e.target.value as any})} className="bg-slate-50 border border-slate-100 p-4 rounded-2xl dark:bg-slate-800 dark:border-dark-border dark:text-dark-text">
          <option>Vegetable</option><option>Fish</option><option>Meat</option><option>Grocery</option>
        </select>
        <input placeholder="ইউনিট" value={form.unit || ''} onChange={e => setForm({...form, unit: e.target.value})} className="bg-slate-50 border border-slate-100 p-4 rounded-2xl dark:bg-slate-800 dark:border-dark-border dark:text-dark-text" />
        <div className="col-span-2">
          <label className="block text-xs font-bold text-slate-400 mb-2 uppercase dark:text-dark-muted">পণ্যের ছবি</label>
          <div className="flex items-center gap-4">
            {form.imageUrl && <img src={form.imageUrl} className="w-16 h-16 rounded-xl object-cover" />}
            <label className="flex-1 bg-slate-50 border border-dashed border-slate-200 p-4 rounded-2xl text-center cursor-pointer hover:bg-slate-100 transition-colors dark:bg-slate-800 dark:border-dark-border dark:hover:bg-slate-700">
              <span className="text-sm text-slate-500 dark:text-dark-muted">{form.imageUrl ? 'ছবি পরিবর্তন করুন' : 'ছবি সিলেক্ট করুন'}</span>
              <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
            </label>
          </div>
        </div>
        <button onClick={add} className="col-span-2 bg-sandwip-blue text-white py-4 rounded-2xl font-bold">যোগ করুন</button>
      </div>
      <div className="grid gap-4">
        {prices.map(p => (
          <div key={p.id} className="bg-white p-5 rounded-2xl flex justify-between items-center border border-slate-100 dark:bg-dark-card dark:border-dark-border">
            <div>
              <p className="font-bold dark:text-dark-text">{p.itemName} - ৳{p.price}</p>
              <p className="text-xs text-slate-500 dark:text-dark-muted">{p.category}</p>
            </div>
            <button onClick={async () => await deleteDoc(doc(db, 'market', p.id))} className="text-red-500 p-2"><Trash2 size={20} /></button>
          </div>
        ))}
      </div>
    </div>
  );
}

function AdminEmergency() {
  const [services, setServices] = useState<EmergencyService[]>([]);
  const [form, setForm] = useState<Partial<EmergencyService>>({ category: 'Hospital' });

  useEffect(() => {
    return onSnapshot(collection(db, 'emergency'), (snap) => setServices(snap.docs.map(d => ({ id: d.id, ...d.data() } as EmergencyService))));
  }, []);

  const add = async () => {
    if (form.name && form.phone) {
      await addDoc(collection(db, 'emergency'), form);
      setForm({ ...form, name: '', phone: '', location: '' });
    }
  };

  return (
    <div className="space-y-8">
      <div className="bg-white p-6 rounded-3xl grid grid-cols-2 gap-4 border border-slate-100 dark:bg-dark-card dark:border-dark-border">
        <input placeholder="নাম" value={form.name || ''} onChange={e => setForm({...form, name: e.target.value})} className="bg-slate-50 border border-slate-100 p-4 rounded-2xl dark:bg-slate-800 dark:border-dark-border dark:text-dark-text" />
        <input placeholder="ফোন" value={form.phone || ''} onChange={e => setForm({...form, phone: e.target.value})} className="bg-slate-50 border border-slate-100 p-4 rounded-2xl dark:bg-slate-800 dark:border-dark-border dark:text-dark-text" />
        <select value={form.category} onChange={e => setForm({...form, category: e.target.value as any})} className="bg-slate-50 border border-slate-100 p-4 rounded-2xl dark:bg-slate-800 dark:border-dark-border dark:text-dark-text">
          <option>Police</option><option>Hospital</option><option>Ambulance</option><option>Pharmacy</option><option>Fire Service</option>
        </select>
        <input placeholder="লোকেশন" value={form.location || ''} onChange={e => setForm({...form, location: e.target.value})} className="bg-slate-50 border border-slate-100 p-4 rounded-2xl dark:bg-slate-800 dark:border-dark-border dark:text-dark-text" />
        <button onClick={add} className="col-span-2 bg-sandwip-blue text-white py-4 rounded-2xl font-bold">যোগ করুন</button>
      </div>
      <div className="grid gap-4">
        {services.map(s => (
          <div key={s.id} className="bg-white p-5 rounded-2xl flex justify-between items-center border border-slate-100 dark:bg-dark-card dark:border-dark-border">
            <div>
              <p className="font-bold dark:text-dark-text">{s.name} ({s.category})</p>
              <p className="text-xs text-slate-500 dark:text-dark-muted">{s.phone} • {s.location}</p>
            </div>
            <button onClick={async () => await deleteDoc(doc(db, 'emergency', s.id))} className="text-red-500 p-2"><Trash2 size={20} /></button>
          </div>
        ))}
      </div>
    </div>
  );
}
