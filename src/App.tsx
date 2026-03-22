import React, { useState, useEffect, useCallback, useRef } from 'react';
import { 
  GoogleAuthProvider, 
  signInWithPopup, 
  signOut, 
  onAuthStateChanged, 
  User as FirebaseUser 
} from 'firebase/auth';
import { 
  doc, 
  getDoc, 
  setDoc, 
  onSnapshot, 
  collection, 
  query, 
  where,
  orderBy, 
  limit, 
  addDoc, 
  updateDoc, 
  serverTimestamp,
  getDocFromServer
} from 'firebase/firestore';
import { auth, db } from './firebase';
import { 
  UserProfile, 
  PublicProfile,
  PrivateData,
  BetEvent, 
  UserBet, 
  ChatMessage,
  OperationType, 
  FirestoreErrorInfo 
} from './types';
import { 
  Layout, 
  Trophy, 
  Coins, 
  Gamepad2, 
  User, 
  ShieldCheck, 
  Shield,
  LogOut, 
  ChevronRight, 
  Plus, 
  CheckCircle2, 
  AlertCircle,
  Camera,
  RefreshCw,
  RotateCw,
  Dices,
  ListChecks,
  Star,
  Settings,
  Wallet,
  ArrowDownToLine,
  TrendingUp,
  History,
  Info,
  QrCode,
  CreditCard,
  Bitcoin,
  LayoutGrid,
  ShieldAlert,
  Ban,
  Search,
  MessageCircle,
  Gift,
  ShoppingBag,
  Target,
  Swords,
  MonitorPlay,
  Menu,
  Crown,
  Gamepad,
  Bomb,
  Gem,
  MessageSquare
} from 'lucide-react';
import { motion, AnimatePresence, Variants } from 'motion/react';
import { formatInTimeZone } from 'date-fns-tz';
import { parseISO } from 'date-fns';
import { cn } from './lib/utils';
import * as OTPAuth from 'otpauth';
import { QRCodeSVG } from 'qrcode.react';
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer 
} from 'recharts';
import { cpf } from 'cpf-cnpj-validator';

const BRASILIA_TZ = 'America/Sao_Paulo';

const tabVariants: Variants = {
  hidden: { opacity: 0, y: 20, filter: 'blur(10px)' },
  visible: { 
    opacity: 1, 
    y: 0, 
    filter: 'blur(0px)',
    transition: { 
      type: 'spring', 
      stiffness: 300, 
      damping: 24, 
      staggerChildren: 0.1 
    } 
  },
  exit: { 
    opacity: 0, 
    y: -20, 
    filter: 'blur(10px)', 
    transition: { duration: 0.2 } 
  }
};

const itemVariants: Variants = {
  hidden: { opacity: 0, y: 20, scale: 0.95 },
  visible: { 
    opacity: 1, 
    y: 0, 
    scale: 1,
    transition: { type: 'spring', stiffness: 300, damping: 24 } 
  }
};

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData.map(provider => ({
        providerId: provider.providerId,
        displayName: provider.displayName,
        email: provider.email,
        photoUrl: provider.photoURL
      })) || []
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

class ErrorBoundary extends React.Component<{ children: React.ReactNode }, { hasError: boolean }> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error: any, errorInfo: any) {
    console.error("ErrorBoundary caught an error", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-zinc-950 flex flex-col items-center justify-center p-6 text-white text-center space-y-4">
          <AlertCircle className="w-16 h-16 text-red-500" />
          <h1 className="text-3xl font-bold">Ops! Algo deu errado.</h1>
          <p className="text-zinc-400 max-w-md">Ocorreu um erro inesperado. Por favor, recarregue a página ou tente novamente mais tarde.</p>
          <button 
            onClick={() => window.location.reload()}
            className="bg-emerald-500 text-zinc-950 font-bold px-8 py-3 rounded-xl"
          >
            Recarregar Página
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppContent />
    </ErrorBoundary>
  );
}

function ReferralBanner() {
  return (
    <div className="bg-[#00ff00]/10 border-b border-[#00ff00]/20 py-2 px-4 flex items-center justify-between overflow-hidden">
      <div className="flex items-center gap-2 animate-pulse">
        <Gift className="w-4 h-4 text-[#00ff00]" />
        <p className="text-[10px] md:text-xs font-bold text-[#00ff00] uppercase tracking-widest truncate">
          Indique um amigo e ganhe R$ 30,00 de saldo REAL para cada amigo que convidar! 💥
        </p>
      </div>
      <button className="bg-[#00ff00] text-black text-[10px] font-black px-3 py-1 rounded-lg uppercase hover:bg-[#00cc00] transition-colors shrink-0">
        Resgatar
      </button>
    </div>
  );
}

function PromoBanner() {
  const [current, setCurrent] = useState(0);
  const banners = [
    {
      image: "https://picsum.photos/seed/casino1/1200/400",
      title: "A EXPERIÊNCIA MORA AQUI",
      subtitle: "GREEN HOUSE",
      cta: "ACESSE"
    },
    {
      image: "https://picsum.photos/seed/casino2/1200/400",
      title: "BÔNUS DE BOAS-VINDAS",
      subtitle: "100% ATÉ R$ 500",
      cta: "DEPOSITAR"
    }
  ];

  useEffect(() => {
    const timer = setInterval(() => setCurrent(s => (s + 1) % banners.length), 5000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="relative aspect-[21/9] md:aspect-[3/1] rounded-[1.5rem] overflow-hidden border border-white/5 group">
      <AnimatePresence mode="wait">
        <motion.div
          key={current}
          initial={{ opacity: 0, x: 100 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -100 }}
          className="absolute inset-0"
        >
          <img src={banners[current].image} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
          <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/40 to-transparent flex flex-col justify-center px-8 md:px-16 space-y-2 md:space-y-4">
            <h3 className="text-2xl md:text-5xl font-black italic text-white leading-none tracking-tighter">
              {banners[current].title}
            </h3>
            <p className="text-[#00ff00] text-xl md:text-4xl font-black italic tracking-tighter">
              {banners[current].subtitle}
            </p>
            <button className="bg-[#00ff00] text-black font-black px-6 py-2 md:py-3 rounded-xl w-fit flex items-center gap-2 text-xs md:text-sm uppercase tracking-widest hover:scale-105 transition-transform">
              {banners[current].cta} <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </motion.div>
      </AnimatePresence>
      
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2">
        {banners.map((_, i) => (
          <div key={i} className={cn("w-2 h-2 rounded-full transition-all", i === current ? "bg-[#00ff00] w-6" : "bg-white/20")} />
        ))}
      </div>
    </div>
  );
}

function CategoryMenu({ onDailyReward, onMinesClick, onAffiliateClick }: { onDailyReward: () => void, onMinesClick: () => void, onAffiliateClick: () => void }) {
  const items = [
    { icon: <Gift className="w-6 h-6" />, label: "Prêmio Diário", onClick: onDailyReward },
    { icon: <Target className="w-6 h-6" />, label: "Mines", onClick: onMinesClick },
    { icon: <Gift className="w-6 h-6" />, label: "Afiliados", onClick: onAffiliateClick },
    { icon: <ShoppingBag className="w-6 h-6" />, label: "Loja" },
    { icon: <Target className="w-6 h-6" />, label: "Missões" },
    { icon: <Trophy className="w-6 h-6" />, label: "Torneios" },
    { icon: <Swords className="w-6 h-6" />, label: "Esportes" }
  ];

  return (
    <div className="flex items-center gap-4 overflow-x-auto pb-4 custom-scrollbar no-scrollbar">
      {items.map((item, i) => (
        <button key={i} onClick={item.onClick} className="flex flex-col items-center gap-2 min-w-[80px] group">
          <div className="w-14 h-14 bg-zinc-900 border border-white/5 rounded-2xl flex items-center justify-center group-hover:border-[#00ff00]/50 group-hover:bg-[#00ff00]/10 transition-all">
            <div className="text-zinc-400 group-hover:text-[#00ff00] transition-colors">{item.icon}</div>
          </div>
          <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-tighter text-center group-hover:text-zinc-300">
            {item.label}
          </span>
        </button>
      ))}
    </div>
  );
}

function SearchBar() {
  return (
    <div className="relative">
      <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-500" />
      <input 
        type="text" 
        placeholder="Pesquise um jogo..." 
        className="w-full bg-zinc-900 border border-white/5 rounded-2xl py-4 pl-12 pr-4 text-sm focus:outline-none focus:border-[#00ff00]/50 transition-all"
      />
    </div>
  );
}

function GameCard({ title, provider, image, onClick }: { title: string, provider: string, image: string, onClick?: () => void }) {
  return (
    <motion.div 
      whileHover={{ y: -5 }}
      onClick={onClick}
      className="bg-zinc-900 border border-white/5 rounded-2xl overflow-hidden group cursor-pointer"
    >
      <div className="relative aspect-[3/4]">
        <img src={image} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" referrerPolicy="no-referrer" />
        <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-transparent opacity-80" />
        <button className="absolute top-2 left-2 p-1.5 bg-black/40 backdrop-blur-md rounded-lg text-white/60 hover:text-yellow-500 transition-colors">
          <Star className="w-4 h-4" />
        </button>
        <div className="absolute bottom-3 left-3 right-3">
          <h4 className="text-sm font-bold truncate">{title}</h4>
          <p className="text-[10px] text-zinc-500 uppercase font-bold">{provider}</p>
        </div>
      </div>
    </motion.div>
  );
}

function GameCategory({ title, games, onSeeAll }: { title: string, games: any[], onSeeAll?: () => void }) {
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-bold italic uppercase tracking-tighter">{title}</h3>
        <button onClick={onSeeAll} className="text-xs font-bold text-zinc-500 hover:text-[#00ff00] flex items-center gap-1 transition-colors">
          Ver todos <ChevronRight className="w-3 h-3" />
        </button>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
        {games.map((game, i) => (
          <GameCard key={i} {...game} />
        ))}
      </div>
    </div>
  );
}


function VipProgress({ level, points }: { level: number, points: number }) {
  const nextLevelPoints = (level + 1) * 100;
  const progress = Math.min((points / nextLevelPoints) * 100, 100);

  return (
    <div className="hidden md:flex flex-col gap-1 w-48">
      <div className="flex justify-between items-center px-1">
        <span className="text-[8px] font-black text-emerald-500 uppercase tracking-widest">VIP Nível {level}</span>
        <span className="text-[8px] font-bold text-zinc-500 uppercase tracking-widest">{points}/{nextLevelPoints} XP</span>
      </div>
      <div className="h-1.5 bg-zinc-900 rounded-full overflow-hidden border border-white/5">
        <motion.div 
          initial={{ width: 0 }}
          animate={{ width: `${progress}%` }}
          className="h-full bg-gradient-to-r from-emerald-600 to-emerald-400 shadow-[0_0_10px_rgba(16,185,129,0.3)]"
        />
      </div>
    </div>
  );
}

function AppContent() {
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [events, setEvents] = useState<BetEvent[]>([]);
  const [userBets, setUserBets] = useState<any[]>([]);
  const [deposits, setDeposits] = useState<any[]>([]);
  const [withdrawals, setWithdrawals] = useState<any[]>([]);
  const [rankings, setRankings] = useState<PublicProfile[]>([]);
  const [activeTab, setActiveTab] = useState<'home' | 'casino' | 'bets' | 'ranking' | 'admin' | 'crash' | 'double' | 'mines' | 'plinko' | 'profile' | 'slots' | 'affiliate'>('home');
  const [verificationStep, setVerificationStep] = useState<number>(0); // 0: none, 1: CPF, 2: Facial, 3: Done
  const [isVerifying, setIsVerifying] = useState(false);
  const [is2FAVerified, setIs2FAVerified] = useState(false);
  const [toast, setToast] = useState<{ message: string, type: 'success' | 'error' } | null>(null);
  const [cpfInput, setCpfInput] = useState('');
  const [isSpinning, setIsSpinning] = useState(false);
  const [spinAngle, setSpinAngle] = useState(0);
  const [rouletteResult, setRouletteResult] = useState<number | null>(null);
  const [showWithdrawModal, setShowWithdrawModal] = useState(false);
  const [showWithdrawVerification, setShowWithdrawVerification] = useState(false);
  const [withdrawalCode, setWithdrawalCode] = useState('');
  const [inputWithdrawalCode, setInputWithdrawalCode] = useState('');
  const [showDepositModal, setShowDepositModal] = useState(false);
  const [withdrawAmount, setWithdrawAmount] = useState('');
  const [depositAmount, setDepositAmount] = useState('');
  const [depositMethod, setDepositMethod] = useState<'pix' | 'card' | 'crypto'>('pix');
  const [pixKey, setPixKey] = useState('');
  const [isWithdrawing, setIsWithdrawing] = useState(false);
  const [isDepositing, setIsDepositing] = useState(false);
  const [lastNotifiedBalance, setLastNotifiedBalance] = useState<number | null>(null);
  const [lastNotifiedLevel, setLastNotifiedLevel] = useState<number | null>(null);
  const [betStatusFilter, setBetStatusFilter] = useState<'all' | 'pending' | 'won' | 'lost'>('all');
  const [betStartDate, setBetStartDate] = useState<string>('');
  const [betEndDate, setBetEndDate] = useState<string>('');
  const videoRef = React.useRef<HTMLVideoElement>(null);

  // Notifications for balance and level
  useEffect(() => {
    if (profile) {
      // Balance notification
      if (profile.balance < 50 && (lastNotifiedBalance === null || lastNotifiedBalance >= 50)) {
        showToast(`Atenção: Seu saldo está baixo (R$ ${profile.balance.toFixed(2)})!`, "error");
      }
      setLastNotifiedBalance(profile.balance);

      // Level notification
      if (lastNotifiedLevel !== null && profile.level > lastNotifiedLevel) {
        showToast(`Parabéns! Você atingiu o nível ${profile.level}!`, "success");
      }
      setLastNotifiedLevel(profile.level);
    }
  }, [profile?.balance, profile?.level]);

  // Camera handling
  useEffect(() => {
    let stream: MediaStream | null = null;
    if (verificationStep === 2 && videoRef.current) {
      navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' } })
        .then(s => {
          stream = s;
          if (videoRef.current) videoRef.current.srcObject = s;
        })
        .catch(err => {
          console.error("Erro ao acessar câmera:", err);
          alert("Não foi possível acessar a câmera. Verifique as permissões.");
        });
    }
    return () => {
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
    };
  }, [verificationStep]);

  // Test connection
  useEffect(() => {
    async function testConnection() {
      try {
        await getDocFromServer(doc(db, 'test', 'connection'));
      } catch (error) {
        if(error instanceof Error && error.message.includes('the client is offline')) {
          console.error("Please check your Firebase configuration.");
        }
      }
    }
    testConnection();
  }, []);

  // Auth Listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (u) => {
      setUser(u);
      if (!u) {
        setProfile(null);
        setLoading(false);
      }
    });
    return unsubscribe;
  }, []);

  const [publicProfile, setPublicProfile] = useState<PublicProfile | null>(null);
  const [privateData, setPrivateData] = useState<PrivateData | null>(null);

  // Combine public and private into profile
  useEffect(() => {
    if (publicProfile && privateData) {
      setProfile({ ...publicProfile, ...privateData });
    } else {
      setProfile(null);
    }
  }, [publicProfile, privateData]);

  // Profile Sync
  useEffect(() => {
    if (!user) return;

    const profileRef = doc(db, 'users', user.uid);
    const privateRef = doc(db, 'users', user.uid, 'private', 'data');

    const unsubPublic = onSnapshot(profileRef, (docSnap) => {
      if (docSnap.exists()) {
        setPublicProfile(docSnap.data() as PublicProfile);
      } else {
        // Create initial public profile
        const initialPublic: PublicProfile = {
          uid: user.uid,
          displayName: user.displayName || 'Usuário',
          role: user.email === 'henriquevinicius511@gmail.com' ? 'admin' : 'user',
          level: 1,
          points: 0,
          isVerified: false,
          verificationStatus: 'pending'
        };
        setDoc(profileRef, initialPublic).catch(e => handleFirestoreError(e, OperationType.WRITE, `users/${user.uid}`));
      }
    }, (error) => handleFirestoreError(error, OperationType.GET, `users/${user.uid}`));

    const unsubPrivate = onSnapshot(privateRef, (docSnap) => {
      if (docSnap.exists()) {
        setPrivateData(docSnap.data() as PrivateData);
      } else {
        // Create initial private data
        const initialPrivate: PrivateData = {
          email: user.email || '',
          balance: 100 // Initial bonus
        };
        setDoc(privateRef, initialPrivate).catch(e => handleFirestoreError(e, OperationType.WRITE, `users/${user.uid}/private/data`));
      }
      setLoading(false);
    }, (error) => handleFirestoreError(error, OperationType.GET, `users/${user.uid}/private/data`));

    return () => {
      unsubPublic();
      unsubPrivate();
    };
  }, [user]);

  // Events Listener
  useEffect(() => {
    if (!user) return;
    const q = query(collection(db, 'events'), orderBy('createdAt', 'desc'), limit(20));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setEvents(snapshot.docs.map(d => ({ id: d.id, ...d.data() } as BetEvent)));
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'events'));
    return unsubscribe;
  }, [user]);

  // User Bets Listener
  useEffect(() => {
    if (!user) return;
    const q = query(collection(db, 'bets'), where('userId', '==', user.uid), orderBy('createdAt', 'desc'), limit(20));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setUserBets(snapshot.docs.map(d => ({ id: d.id, ...d.data() })));
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'bets'));

    const qDeposits = query(collection(db, 'deposits'), where('userId', '==', user.uid), orderBy('createdAt', 'desc'), limit(50));
    const unsubDeposits = onSnapshot(qDeposits, (snapshot) => {
      setDeposits(snapshot.docs.map(d => ({ id: d.id, ...d.data() })));
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'deposits'));

    const qWithdrawals = query(collection(db, 'withdrawals'), where('userId', '==', user.uid), orderBy('createdAt', 'desc'), limit(50));
    const unsubWithdrawals = onSnapshot(qWithdrawals, (snapshot) => {
      setWithdrawals(snapshot.docs.map(d => ({ id: d.id, ...d.data() })));
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'withdrawals'));

    return () => {
      unsubscribe();
      unsubDeposits();
      unsubWithdrawals();
    };
  }, [user]);

  // Rankings Listener
  useEffect(() => {
    if (!user) return;
    const q = query(collection(db, 'users'), orderBy('points', 'desc'), limit(10));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setRankings(snapshot.docs.map(d => d.data() as PublicProfile));
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'users'));
    return unsubscribe;
  }, [user]);

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const recordWin = useCallback(async (gameType: string, amount: number, multiplier: number) => {
    if (!user || !profile) return;
    try {
      await addDoc(collection(db, 'recent_wins'), {
        userId: user.uid,
        displayName: profile.displayName || 'Usuário',
        gameType,
        amount,
        multiplier,
        createdAt: serverTimestamp()
      });
    } catch (error) {
      console.error("Error recording win:", error);
    }
  }, [user, profile]);

  const login = async () => {
    const provider = new GoogleAuthProvider();
    try {
      await signInWithPopup(auth, provider);
    } catch (error) {
      console.error("Login failed", error);
    }
  };

  const logout = () => signOut(auth);

  const handleRouletteSpin = async () => {
    if (!profile || isSpinning) return;

    const now = new Date();
    const nowBrasilia = formatInTimeZone(now, BRASILIA_TZ, 'yyyy-MM-dd');
    
    if (profile.lastRouletteSpin) {
      const lastSpinDate = formatInTimeZone(parseISO(profile.lastRouletteSpin), BRASILIA_TZ, 'yyyy-MM-dd');
      if (nowBrasilia === lastSpinDate) {
        showToast("Você já girou a roleta hoje! Volte amanhã após a meia-noite.", "error");
        return;
      }
    }

    setIsSpinning(true);
    setRouletteResult(null);
    
    // Play spin sound
    const spinSound = new Audio('https://assets.mixkit.co/active_storage/sfx/2013/2013-preview.mp3');
    spinSound.volume = 0.5;
    spinSound.play().catch(() => {});

    // Calculate random rotation (at least 5 full spins + random offset)
    const extraSpins = 5 + Math.floor(Math.random() * 5);
    const randomOffset = Math.floor(Math.random() * 360);
    const newAngle = spinAngle + (extraSpins * 360) + randomOffset;
    setSpinAngle(newAngle);

    // Simulate spin duration
    setTimeout(async () => {
      const prize = Math.floor(Math.random() * 50) + 10;
      setRouletteResult(prize);
      
      // Play win sound
      const winSound = new Audio('https://assets.mixkit.co/active_storage/sfx/1435/1435-preview.mp3');
      winSound.volume = 0.5;
      winSound.play().catch(() => {});

      try {
        const profileRef = doc(db, 'users', profile.uid);
        const privateRef = doc(db, 'users', profile.uid, 'private', 'data');
        
        await Promise.all([
          updateDoc(profileRef, {
            points: profile.points + 5
          }),
          updateDoc(privateRef, {
            balance: profile.balance + prize,
            lastRouletteSpin: now.toISOString()
          })
        ]);
      } catch (e) {
        handleFirestoreError(e, OperationType.UPDATE, `users/${profile.uid}`);
      }
      
      setIsSpinning(false);
    }, 4000); // 4 seconds spin
  };

  const handleVerification = async () => {
    if (!profile || isVerifying) return;
    if (verificationStep === 1) {
      if (!cpf.isValid(cpfInput)) {
        return showToast("CPF Inválido. Por favor, verifique o número informado.", "error");
      }
      setVerificationStep(2);
    } else if (verificationStep === 2) {
      // Facial verification simulation
      setIsVerifying(true);
      setTimeout(async () => {
        try {
          const profileRef = doc(db, 'users', profile.uid);
          const privateRef = doc(db, 'users', profile.uid, 'private', 'data');
          
          await Promise.all([
            updateDoc(profileRef, {
              isVerified: true,
              verificationStatus: 'verified'
            }),
            updateDoc(privateRef, {
              cpf: cpfInput
            })
          ]);
          setVerificationStep(3);
        } catch (e) {
          handleFirestoreError(e, OperationType.UPDATE, `users/${profile.uid}`);
        } finally {
          setIsVerifying(false);
        }
      }, 2000);
    }
  };

  const handleDeposit = async () => {
    if (!user || !profile) return;
    const amount = parseFloat(depositAmount);
    if (isNaN(amount) || amount < 10) return showToast("Valor mínimo de depósito é R$ 10", "error");

    // Check daily deposit limit
    if (profile.depositLimitDaily) {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const todayDeposits = deposits.filter(d => d.createdAt?.toDate() >= today);
      const totalToday = todayDeposits.reduce((sum, d) => sum + d.amount, 0);
      if (totalToday + amount > profile.depositLimitDaily) {
        return showToast(`Limite de depósito diário excedido. Você já depositou R$ ${totalToday.toFixed(2)} hoje.`, "error");
      }
    }

    setIsDepositing(true);
    try {
      const depositId = Math.random().toString(36).substring(2, 15);
      const depositRef = doc(db, 'deposits', depositId);
      
      const newDeposit: any = {
        id: depositId,
        userId: user.uid,
        amount,
        method: depositMethod,
        status: 'completed',
        createdAt: serverTimestamp()
      };

      await setDoc(depositRef, newDeposit);
      
      const privateRef = doc(db, 'users', user.uid, 'private', 'data');
      await updateDoc(privateRef, {
        balance: profile.balance + amount
      });

      showToast(`Depósito de R$ ${amount.toFixed(2)} realizado com sucesso!`, "success");
      setShowDepositModal(false);
      setDepositAmount('');
    } catch (e) {
      handleFirestoreError(e, OperationType.CREATE, 'deposits');
      showToast("Erro ao processar depósito", "error");
    } finally {
      setIsDepositing(false);
    }
  };

  const handleWithdraw = async () => {
    if (!profile || !withdrawAmount || !pixKey) return;
    const amount = parseFloat(withdrawAmount);
    if (amount < 20) return showToast("Valor mínimo de saque: R$ 20,00", "error");
    if (amount > profile.balance) return showToast("Saldo insuficiente", "error");

    // Extra confirmation for high-value withdrawals (> R$ 500)
    if (amount > 500 && !showWithdrawVerification) {
      const code = Math.floor(100000 + Math.random() * 900000).toString();
      setWithdrawalCode(code);
      setShowWithdrawVerification(true);
      showToast("Um código de confirmação foi enviado ao seu e-mail.", "success");
      return;
    }

    if (amount > 500 && showWithdrawVerification) {
      if (inputWithdrawalCode !== withdrawalCode) {
        return showToast("Código de confirmação incorreto.", "error");
      }
    }

    setIsWithdrawing(true);
    try {
      const privateRef = doc(db, 'users', profile.uid, 'private', 'data');
      await updateDoc(privateRef, {
        balance: profile.balance - amount
      });

      await addDoc(collection(db, 'withdrawals'), {
        userId: profile.uid,
        amount,
        pixKey,
        status: 'pending',
        createdAt: serverTimestamp(),
        verified: amount > 500
      });

      showToast("Solicitação de saque enviada com sucesso!");
      setShowWithdrawModal(false);
      setShowWithdrawVerification(false);
      setWithdrawAmount('');
      setPixKey('');
      setInputWithdrawalCode('');
      setWithdrawalCode('');
    } catch (e) {
      handleFirestoreError(e, OperationType.CREATE, 'withdrawals');
    } finally {
      setIsWithdrawing(false);
    }
  };

  const checkLossLimit = (betAmount: number) => {
    if (!profile) return true;
    if (profile.lossLimitDaily) {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const todayBets = userBets.filter(b => b.createdAt?.toDate() >= today && b.status === 'lost');
      const totalLostToday = todayBets.reduce((sum, b) => sum + b.amount, 0);
      if (totalLostToday + betAmount > profile.lossLimitDaily) {
        showToast(`Limite de perda diária excedido. Você já perdeu R$ ${totalLostToday.toFixed(2)} hoje.`, "error");
        return false;
      }
    }
    return true;
  };

  const placeBet = async (event: BetEvent, selection: string) => {
    if (!profile) return;
    const betAmount = 10; // Default bet amount for quick bets
    if (profile.balance < betAmount) return showToast("Saldo insuficiente", "error");

    if (!checkLossLimit(betAmount)) return;

    try {
      const privateRef = doc(db, 'users', profile.uid, 'private', 'data');
      await updateDoc(privateRef, {
        balance: profile.balance - betAmount
      });

      await addDoc(collection(db, 'bets'), {
        userId: profile.uid,
        eventId: event.id,
        eventTitle: event.title,
        amount: betAmount,
        prediction: selection,
        odds: event.odds,
        status: 'pending',
        createdAt: serverTimestamp()
      });

      showToast(`Aposta de R$ ${betAmount} realizada em ${event.title}!`);
    } catch (e) {
      handleFirestoreError(e, OperationType.CREATE, 'bets');
    }
  };

  const updateBalance = async (newBalance: number) => {
    if (!profile) return;
    try {
      const privateRef = doc(db, 'users', profile.uid, 'private', 'data');
      await updateDoc(privateRef, { balance: newBalance });
    } catch (e) {
      handleFirestoreError(e, OperationType.UPDATE, `users/${profile.uid}/private/data`);
    }
  };

  const handleDailyReward = async () => {
    if (!profile) return showToast("Faça login para resgatar", "error");
    
    const lastReward = profile.lastDailyReward ? parseISO(profile.lastDailyReward) : new Date(0);
    const now = new Date();
    const diff = now.getTime() - lastReward.getTime();
    const hours24 = 24 * 60 * 60 * 1000;

    if (diff < hours24) {
      const remaining = hours24 - diff;
      const hours = Math.floor(remaining / (60 * 60 * 1000));
      const minutes = Math.floor((remaining % (60 * 60 * 1000)) / (60 * 1000));
      return showToast(`Prêmio disponível em ${hours}h ${minutes}m`, "error");
    }

    const reward = Math.floor(Math.random() * 5) + 1; // R$ 1-5
    await updateBalance(profile.balance + reward);
    
    try {
      const privateRef = doc(db, 'users', profile.uid, 'private', 'data');
      await updateDoc(privateRef, { lastDailyReward: now.toISOString() });
      showToast(`Você resgatou R$ ${reward.toFixed(2)}!`, "success");
    } catch (e) {
      console.error("Error updating lastDailyReward", e);
    }
  };

  if (loading && !user) {
    return (
      <div className="min-h-screen bg-zinc-950 flex flex-col items-center justify-center text-white gap-4">
        <RefreshCw className="animate-spin w-12 h-12 text-emerald-500" />
        <p className="text-zinc-500 font-mono animate-pulse">Carregando LucrandoBet...</p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-zinc-950 flex flex-col items-center justify-center p-6 text-white font-sans">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center space-y-6 max-w-md"
        >
          <div className="w-20 h-20 bg-emerald-500 rounded-2xl flex items-center justify-center mx-auto shadow-lg shadow-emerald-500/20">
            <Gamepad2 className="w-12 h-12 text-zinc-950" />
          </div>
          <h1 className="text-5xl font-bold tracking-tighter">LucrandoBet</h1>
          <p className="text-zinc-400 text-lg">A plataforma de apostas definitiva. Cassino, slots e palpites em tempo real.</p>
          <button 
            onClick={login}
            className="w-full bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-bold py-4 rounded-xl transition-all transform hover:scale-[1.02] active:scale-[0.98] flex items-center justify-center gap-2"
          >
            Entrar com Google
          </button>
        </motion.div>
      </div>
    );
  }

  if (user && profile?.twoFactorEnabled && !is2FAVerified) {
    return (
      <div className="min-h-screen bg-zinc-950 flex flex-col items-center justify-center p-6 text-white font-sans">
        <TwoFactorPrompt 
          secret={profile.twoFactorSecret || ''} 
          onSuccess={() => setIs2FAVerified(true)} 
          onCancel={logout} 
        />
      </div>
    );
  }

  if (profile?.selfExclusionUntil && new Date(profile.selfExclusionUntil) > new Date()) {
    return (
      <div className="min-h-screen bg-zinc-950 flex flex-col items-center justify-center p-6 text-white font-sans text-center space-y-6">
        <div className="w-20 h-20 bg-red-500/10 rounded-2xl flex items-center justify-center mx-auto">
          <Ban className="w-12 h-12 text-red-500" />
        </div>
        <h1 className="text-4xl font-black uppercase tracking-tighter">Conta Suspensa</h1>
        <div className="bg-zinc-900 border border-zinc-800 p-8 rounded-[2.5rem] space-y-4 max-w-md">
          <p className="text-zinc-400">Você ativou a autoexclusão temporária como parte do nosso compromisso com o jogo responsável.</p>
          <p className="text-emerald-500 font-bold">Sua conta estará disponível novamente em:</p>
          <p className="text-2xl font-mono font-bold">{new Date(profile.selfExclusionUntil).toLocaleString()}</p>
        </div>
        <button 
          onClick={logout}
          className="bg-zinc-800 text-zinc-400 font-bold px-8 py-3 rounded-xl hover:bg-zinc-700 transition-colors"
        >
          Sair da Conta
        </button>
      </div>
    );
  }

  if (profile && !profile.isVerified && verificationStep === 0) {
    return (
      <div className="min-h-screen bg-zinc-950 flex items-center justify-center p-6 text-white font-sans">
        <div className="max-w-md w-full bg-zinc-900 border border-zinc-800 p-10 rounded-[3rem] space-y-8 relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-emerald-500 to-transparent opacity-50" />
          
          <div className="text-center space-y-3">
            <div className="w-20 h-20 bg-emerald-500/10 rounded-3xl flex items-center justify-center mx-auto mb-4 border border-emerald-500/20 shadow-2xl shadow-emerald-500/5">
              <ShieldCheck className="w-10 h-10 text-emerald-500" />
            </div>
            <h2 className="text-4xl font-black italic uppercase tracking-tighter">Legitimus</h2>
            <p className="text-zinc-500 text-xs font-bold uppercase tracking-widest">Verificação de Identidade Facial</p>
          </div>

          <div className="space-y-4 bg-zinc-800/30 p-6 rounded-3xl border border-zinc-800">
            <ChecklistItem icon={<User />} label="Cadastro de Perfil" status="done" />
            <ChecklistItem icon={<ListChecks />} label="Informar CPF" status="pending" />
            <ChecklistItem icon={<Camera />} label="Biometria Facial" status="pending" />
          </div>

          <div className="space-y-3">
            <button 
              onClick={() => setVerificationStep(1)}
              className="w-full bg-emerald-500 text-zinc-950 font-black py-5 rounded-2xl hover:bg-emerald-400 transition-all shadow-xl shadow-emerald-500/20 uppercase tracking-widest text-sm"
            >
              Iniciar Verificação
            </button>
            <button 
              onClick={() => setVerificationStep(-1)}
              className="w-full text-zinc-500 text-xs font-bold py-3 hover:text-zinc-300 transition-colors uppercase tracking-widest"
            >
              Pular por enquanto
            </button>
            <button 
              onClick={logout}
              className="w-full text-zinc-600 text-[10px] font-black hover:text-zinc-400 transition-colors uppercase tracking-widest"
            >
              Sair da Conta
            </button>
          </div>

          <div className="flex items-center justify-center gap-2 opacity-30">
            <div className="w-1 h-1 bg-zinc-500 rounded-full" />
            <div className="w-1 h-1 bg-zinc-500 rounded-full" />
            <div className="w-1 h-1 bg-zinc-500 rounded-full" />
          </div>
        </div>
      </div>
    );
  }

  if (verificationStep === 1 || verificationStep === 2) {
    return (
      <div className="min-h-screen bg-zinc-950 flex items-center justify-center p-6 text-white">
        <div className="max-w-md w-full bg-zinc-900 border border-zinc-800 p-8 rounded-3xl space-y-6">
          {verificationStep === 1 ? (
            <>
              <h2 className="text-2xl font-bold">Passo 1: CPF</h2>
              <input 
                type="text" 
                placeholder="000.000.000-00"
                value={cpfInput}
                onChange={(e) => setCpfInput(e.target.value)}
                className="w-full bg-zinc-800 border border-zinc-700 rounded-xl p-3 focus:outline-none focus:border-emerald-500"
              />
              <button 
                onClick={handleVerification}
                className="w-full bg-emerald-500 text-zinc-950 font-bold py-3 rounded-xl"
              >
                Próximo
              </button>
            </>
          ) : (
            <>
              <h2 className="text-2xl font-bold">Passo 2: Facial</h2>
              <div className="aspect-video bg-zinc-800 rounded-2xl flex items-center justify-center border-2 border-zinc-700 overflow-hidden relative">
                <video 
                  ref={videoRef} 
                  autoPlay 
                  playsInline 
                  muted 
                  className="w-full h-full object-cover scale-x-[-1]"
                />
                <div className="absolute inset-0 border-4 border-emerald-500/30 rounded-full m-4 pointer-events-none"></div>
              </div>
              <p className="text-sm text-zinc-400 text-center">Posicione seu rosto no centro da câmera.</p>
              <button 
                onClick={handleVerification}
                disabled={isVerifying}
                className="w-full bg-emerald-500 text-zinc-950 font-bold py-3 rounded-xl flex items-center justify-center gap-2"
              >
                {isVerifying ? <RefreshCw className="animate-spin w-5 h-5" /> : null}
                {isVerifying ? "Verificando..." : "Capturar e Verificar"}
              </button>
            </>
          )}
        </div>
      </div>
    );
  }

  const filteredBets = userBets.filter(bet => {
    const matchesStatus = betStatusFilter === 'all' || bet.status === betStatusFilter;
    
    if (!bet.createdAt) return matchesStatus;
    
    const betDate = bet.createdAt.toDate();
    const matchesStartDate = !betStartDate || betDate >= new Date(betStartDate + 'T00:00:00');
    const matchesEndDate = !betEndDate || betDate <= new Date(betEndDate + 'T23:59:59');
    
    return matchesStatus && matchesStartDate && matchesEndDate;
  });

  return (
    <div className="min-h-screen bg-[#050505] text-white font-sans selection:bg-[#00ff00]/30">
      <ReferralBanner />
      {/* Header */}
      <header className="sticky top-0 z-[100] bg-[#050505]/80 backdrop-blur-2xl border-b border-white/5 px-4 md:px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-8">
          <div className="flex items-center gap-3 md:gap-4 group cursor-pointer" onClick={() => setActiveTab('home')}>
            <div className="w-10 h-10 md:w-12 md:h-12 bg-[#00ff00]/10 rounded-xl md:rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform duration-500">
              <Layout className="w-6 h-6 md:w-7 md:h-7 text-[#00ff00]" />
            </div>
            <div className="flex flex-col">
              <h1 className="text-xl md:text-2xl font-black italic uppercase tracking-tighter text-white leading-none">Lucrando<span className="text-[#00ff00]">Bet</span></h1>
              <span className="text-[7px] md:text-[8px] font-bold text-zinc-500 uppercase tracking-[0.3em] mt-1">Premium Platform</span>
            </div>
          </div>
        </div>
        
        <div className="flex items-center gap-2 md:gap-4">
          {profile ? (
            <>
              <VipProgress level={profile.level} points={profile.points} />
              <div className="bg-zinc-900 px-3 md:px-4 py-2 rounded-xl flex items-center gap-2 border border-white/5">
                <Coins className="w-3 h-3 md:w-4 md:h-4 text-[#00ff00]" />
                <span className="font-mono font-bold text-xs md:text-base">R$ {profile.balance.toFixed(2)}</span>
              </div>

              <button 
                onClick={() => setShowWithdrawModal(true)}
                className="hidden sm:flex bg-zinc-800 text-white px-4 py-2 rounded-xl items-center gap-2 hover:bg-zinc-700 transition-all border border-white/5"
              >
                <ArrowDownToLine className="w-4 h-4" />
                <span className="text-xs font-bold uppercase">Sacar</span>
              </button>

              <button 
                onClick={() => setShowDepositModal(true)}
                className="bg-[#00ff00] text-black px-4 md:px-6 py-2 rounded-xl flex items-center gap-2 hover:bg-[#00cc00] transition-all shadow-lg shadow-[#00ff00]/10"
              >
                <Plus className="w-4 h-4" />
                <span className="text-xs font-black uppercase">Depositar</span>
              </button>

              <button onClick={() => setActiveTab('profile')} className="w-10 h-10 bg-zinc-900 border border-white/5 rounded-xl flex items-center justify-center hover:border-[#00ff00]/30 transition-colors">
                <User className="w-5 h-5 text-zinc-400" />
              </button>
            </>
          ) : (
            <button 
              onClick={login}
              className="bg-[#00ff00] text-black font-black px-8 py-3 rounded-xl text-sm uppercase tracking-widest hover:bg-[#00cc00] transition-colors shadow-lg shadow-[#00ff00]/10"
            >
              Entrar
            </button>
          )}
        </div>
      </header>

      <main className="max-w-7xl mx-auto p-4 md:p-6 pb-32 lg:pb-24 flex flex-col lg:flex-row gap-8">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:flex flex-col gap-2 w-64 shrink-0 sticky top-24 h-fit">
          <SidebarLink active={activeTab === 'home'} onClick={() => setActiveTab('home')} icon={<Gamepad2 />} label="Início" />
          <SidebarLink active={activeTab === 'slots'} onClick={() => setActiveTab('slots')} icon={<LayoutGrid />} label="Slots" />
          <SidebarLink active={activeTab === 'crash'} onClick={() => setActiveTab('crash')} icon={<TrendingUp />} label="Crash" />
          <SidebarLink active={activeTab === 'double'} onClick={() => setActiveTab('double')} icon={<Dices />} label="Double" />
          <SidebarLink active={activeTab === 'mines'} onClick={() => setActiveTab('mines')} icon={<Target />} label="Mines" />
          <SidebarLink active={activeTab === 'plinko'} onClick={() => setActiveTab('plinko')} icon={<LayoutGrid />} label="Plinko" />
          <SidebarLink active={activeTab === 'bets'} onClick={() => setActiveTab('bets')} icon={<Trophy />} label="Esportes" />
          <SidebarLink active={activeTab === 'ranking'} onClick={() => setActiveTab('ranking')} icon={<User />} label="Ranking" />
          <SidebarLink active={activeTab === 'affiliate'} onClick={() => setActiveTab('affiliate')} icon={<Gift />} label="Afiliados" />
          <SidebarLink active={activeTab === 'profile'} onClick={() => setActiveTab('profile')} icon={<User />} label="Perfil" />
          <div className="mt-8 pt-8 border-t border-zinc-800">
            <h4 className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest px-4 mb-4">Suporte</h4>
            <SidebarLink active={false} onClick={() => showToast("Suporte via Chat em breve!")} icon={<Info />} label="Central de Ajuda" />
          </div>
        </aside>

        <div className="flex-1">
          <AnimatePresence mode="wait">
            {activeTab === 'home' && (
            <motion.div 
              key="home"
              variants={tabVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
              className="space-y-8"
            >
              <RecentWinsTicker />
              <PromoBanner />
              <CategoryMenu onDailyReward={handleDailyReward} onMinesClick={() => setActiveTab('mines')} onAffiliateClick={() => setActiveTab('affiliate')} />
              <SearchBar />

              <GameCategory 
                title="Jogos da PG" 
                games={[
                  { title: "Fortune Tiger", provider: "PG Soft", image: "https://picsum.photos/seed/tiger/300/400" },
                  { title: "Fortune Dragon", provider: "PG Soft", image: "https://picsum.photos/seed/dragon/300/400" },
                  { title: "Futebol Fever", provider: "PG Soft", image: "https://picsum.photos/seed/soccer/300/400" },
                  { title: "Fortune Ox", provider: "PG Soft", image: "https://picsum.photos/seed/ox/300/400" },
                  { title: "Fortune Mouse", provider: "PG Soft", image: "https://picsum.photos/seed/mouse/300/400" },
                  { title: "Ganesha Gold", provider: "PG Soft", image: "https://picsum.photos/seed/ganesha/300/400" }
                ]}
              />

              <GameCategory 
                title="Crash Games" 
                games={[
                  { title: "Aviator", provider: "Spribe", image: "https://picsum.photos/seed/aviator/300/400", onClick: () => setActiveTab('crash') },
                  { title: "JetX", provider: "SmartSoft", image: "https://picsum.photos/seed/jetx/300/400" },
                  { title: "Spaceman", provider: "Pragmatic", image: "https://picsum.photos/seed/spaceman/300/400" },
                  { title: "Mines", provider: "Spribe", image: "https://picsum.photos/seed/mines/300/400", onClick: () => setActiveTab('mines') },
                  { title: "Penalty Shoot Out", provider: "Evoplay", image: "https://picsum.photos/seed/penalty/300/400" },
                  { title: "Balloon", provider: "SmartSoft", image: "https://picsum.photos/seed/balloon/300/400" }
                ]}
              />

              {/* Live Bets Section */}
              <motion.section variants={itemVariants} className="space-y-4">
                <div className="flex items-center justify-between border-l-4 border-[#00ff00] pl-4">
                  <h3 className="text-xl font-bold uppercase tracking-widest">Apostas em Tempo Real</h3>
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 bg-[#00ff00] rounded-full animate-pulse" />
                    <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">Live</span>
                  </div>
                </div>
                <div className="bg-zinc-900/50 border border-white/5 rounded-[2rem] overflow-hidden">
                  <div className="grid grid-cols-4 p-4 text-[10px] font-bold text-zinc-500 uppercase tracking-widest border-b border-white/5">
                    <span>Jogo</span>
                    <span>Jogador</span>
                    <span>Aposta</span>
                    <span className="text-right">Multiplicador</span>
                  </div>
                  <div className="divide-y divide-white/5">
                    {[
                      { game: 'Crash', player: 'h***7', amount: 50.00, mult: 2.50, win: true },
                      { game: 'Mines', player: 'v***2', amount: 10.00, mult: 1.80, win: true },
                      { game: 'Double', player: 'r***9', amount: 100.00, mult: 2.00, win: true },
                      { game: 'Slots', player: 'm***k', amount: 2.50, mult: 50.00, win: true },
                      { game: 'Crash', player: 'l***p', amount: 20.00, mult: 1.20, win: true }
                    ].map((bet, i) => (
                      <div key={i} className="grid grid-cols-4 p-4 items-center hover:bg-white/5 transition-colors">
                        <span className="text-xs font-bold text-zinc-400">{bet.game}</span>
                        <span className="text-xs font-bold text-zinc-200">{bet.player}</span>
                        <span className="text-xs font-mono text-zinc-400">R$ {bet.amount.toFixed(2)}</span>
                        <div className="text-right">
                          <span className="text-xs font-black text-[#00ff00] bg-[#00ff00]/10 px-2 py-1 rounded-lg">
                            {bet.mult.toFixed(2)}x
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </motion.section>

              {/* Daily Roulette Section */}
              <motion.section variants={itemVariants} className="relative overflow-hidden bg-zinc-900 border border-white/5 rounded-[2.5rem] p-8 md:p-12 shadow-2xl">
                <div className="relative z-10 flex flex-col lg:flex-row items-center gap-12">
                  <div className="flex-1 space-y-6 text-center lg:text-left">
                    <div className="inline-flex items-center gap-2 bg-[#00ff00]/10 border border-[#00ff00]/20 px-4 py-2 rounded-full">
                      <Star className="w-4 h-4 text-[#00ff00] fill-[#00ff00]" />
                      <span className="text-[#00ff00] text-xs font-black uppercase tracking-widest">Bônus Diário</span>
                    </div>
                    <h2 className="text-4xl md:text-6xl font-black italic uppercase tracking-tighter leading-none">
                      Giro <span className="text-[#00ff00]">Diário</span><br />da Sorte!
                    </h2>
                    <p className="text-zinc-400 text-lg max-w-md mx-auto lg:mx-0">
                      Tente sua sorte todos os dias após a meia-noite e ganhe bônus exclusivos para turbinar suas apostas.
                    </p>
                    
                    <div className="flex flex-col sm:flex-row gap-4 justify-center lg:justify-start">
                      <motion.button 
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={handleRouletteSpin}
                        disabled={isSpinning}
                        className={cn(
                          "px-10 py-5 bg-[#00ff00] text-black font-black rounded-2xl shadow-xl shadow-[#00ff00]/20 flex items-center justify-center gap-3 uppercase tracking-widest text-sm transition-all",
                          isSpinning && "opacity-50 cursor-not-allowed grayscale"
                        )}
                      >
                        <RefreshCw className={cn("w-5 h-5", isSpinning && "animate-spin")} />
                        {isSpinning ? "Girando..." : "Girar Roleta"}
                      </motion.button>
                    </div>

                    <AnimatePresence>
                      {rouletteResult && (
                        <motion.div 
                          initial={{ opacity: 0, y: 20, scale: 0.8 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          exit={{ opacity: 0, scale: 0.8 }}
                          className="bg-[#00ff00]/10 border border-[#00ff00]/20 p-6 rounded-3xl inline-block"
                        >
                          <p className="text-zinc-400 text-xs font-bold uppercase tracking-widest mb-1">Você ganhou</p>
                          <p className="text-4xl font-black text-[#00ff00] italic">R$ {rouletteResult.toFixed(2)}</p>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>

                  {/* Visual Roulette Wheel */}
                  <div className="relative w-64 h-64 md:w-80 md:h-80 shrink-0">
                    <div className="absolute inset-0 bg-[#00ff00]/20 blur-[100px] rounded-full" />
                    
                    {/* The Wheel */}
                    <motion.div 
                      style={{ rotate: spinAngle }}
                      transition={{ type: "spring", stiffness: 20, damping: 15 }}
                      className="relative w-full h-full rounded-full border-8 border-zinc-800 shadow-2xl overflow-hidden bg-zinc-950"
                    >
                      {/* Wheel Segments */}
                      {[...Array(12)].map((_, i) => (
                        <div 
                          key={i}
                          className="absolute top-0 left-1/2 w-1 h-full origin-bottom bg-zinc-800"
                          style={{ transform: `translateX(-50%) rotate(${i * 30}deg)` }}
                        />
                      ))}
                      {[...Array(12)].map((_, i) => (
                        <div 
                          key={i}
                          className="absolute top-4 left-1/2 -translate-x-1/2 origin-bottom text-[10px] font-black text-zinc-600"
                          style={{ transform: `rotate(${i * 30 + 15}deg) translateY(20px)` }}
                        >
                          R${(i + 1) * 10}
                        </div>
                      ))}
                      
                      {/* Center Hub */}
                      <div className="absolute inset-0 m-auto w-12 h-12 bg-zinc-900 border-4 border-zinc-800 rounded-full flex items-center justify-center shadow-inner">
                        <div className="w-4 h-4 bg-[#00ff00] rounded-full shadow-[0_0_15px_rgba(0,255,0,0.5)]" />
                      </div>
                    </motion.div>

                    {/* Pointer */}
                    <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-2 z-20">
                      <div className="w-6 h-8 bg-[#00ff00] clip-path-triangle shadow-lg" style={{ clipPath: 'polygon(0% 0%, 100% 0%, 50% 100%)' }} />
                    </div>
                  </div>
                </div>
                
                {/* Background Accents */}
                <div className="absolute top-0 right-0 w-1/2 h-full bg-gradient-to-l from-[#00ff00]/5 to-transparent pointer-events-none" />
              </motion.section>
            </motion.div>
          )}

          {activeTab === 'casino' && (
            <motion.div 
              key="casino"
              variants={tabVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
              className="space-y-8"
            >
              <motion.div variants={itemVariants} className="flex items-center justify-between">
                <h2 className="text-3xl font-bold italic uppercase tracking-tighter">Cassino LucrandoBet</h2>
                <div className="flex gap-2">
                  <span className="bg-zinc-800 px-3 py-1 rounded-full text-[10px] font-bold text-zinc-400 uppercase">Evolution Gaming</span>
                  <span className="bg-zinc-800 px-3 py-1 rounded-full text-[10px] font-bold text-zinc-400 uppercase">Pragmatic Play</span>
                </div>
              </motion.div>

              {/* LucrandoBet Originals */}
              <motion.section variants={itemVariants} className="space-y-4">
                <div className="flex items-center gap-2 border-l-4 border-emerald-500 pl-4">
                  <h3 className="text-xl font-bold uppercase tracking-widest">Originais LucrandoBet</h3>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <motion.div 
                    whileHover={{ 
                      scale: 1.02, 
                      y: -5,
                      borderColor: 'rgba(16, 185, 129, 0.5)',
                      boxShadow: '0 20px 25px -5px rgba(16, 185, 129, 0.1)'
                    }} 
                    whileTap={{ scale: 0.98 }} 
                    onClick={() => setActiveTab('crash')}
                    className="aspect-video bg-zinc-900 rounded-2xl border border-zinc-800 overflow-hidden group relative cursor-pointer transition-colors duration-300"
                  >
                    <img 
                      src="https://picsum.photos/seed/crash/800/450" 
                      alt="Crash Game" 
                      className="w-full h-full object-cover opacity-60 group-hover:opacity-100 group-hover:scale-110 transition-all duration-500"
                      referrerPolicy="no-referrer"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-zinc-950 to-transparent flex flex-col justify-end p-6">
                      <span className="text-[10px] font-bold text-emerald-500 uppercase">Original</span>
                      <h4 className="text-2xl font-bold italic uppercase tracking-tighter">Crash Game</h4>
                      <p className="text-zinc-400 text-sm mb-4">Multiplique seus ganhos antes do crash!</p>
                      <button className="bg-emerald-500 text-zinc-950 text-sm font-bold py-3 px-6 rounded-xl opacity-0 group-hover:opacity-100 transition-all transform translate-y-2 group-hover:translate-y-0">Jogar Agora</button>
                    </div>
                  </motion.div>

                  <motion.div 
                    whileHover={{ 
                      scale: 1.02, 
                      y: -5,
                      borderColor: 'rgba(16, 185, 129, 0.5)',
                      boxShadow: '0 20px 25px -5px rgba(16, 185, 129, 0.1)'
                    }} 
                    whileTap={{ scale: 0.98 }} 
                    onClick={() => setActiveTab('double')}
                    className="aspect-video bg-zinc-900 rounded-2xl border border-zinc-800 overflow-hidden group relative cursor-pointer transition-colors duration-300"
                  >
                    <img 
                      src="https://picsum.photos/seed/double/800/450" 
                      alt="Double Game" 
                      className="w-full h-full object-cover opacity-60 group-hover:opacity-100 group-hover:scale-110 transition-all duration-500"
                      referrerPolicy="no-referrer"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-zinc-950 to-transparent flex flex-col justify-end p-6">
                      <span className="text-[10px] font-bold text-emerald-500 uppercase">Original</span>
                      <h4 className="text-2xl font-bold italic uppercase tracking-tighter">Double Game</h4>
                      <p className="text-zinc-400 text-sm mb-4">Escolha sua cor e dobre sua aposta!</p>
                      <button className="bg-emerald-500 text-zinc-950 text-sm font-bold py-3 px-6 rounded-xl opacity-0 group-hover:opacity-100 transition-all transform translate-y-2 group-hover:translate-y-0">Jogar Agora</button>
                    </div>
                  </motion.div>
                </div>
              </motion.section>

              {/* Pragmatic Play Slots */}
              <motion.section variants={itemVariants} className="space-y-4">
                <div className="flex items-center gap-2 border-l-4 border-emerald-500 pl-4">
                  <h3 className="text-xl font-bold uppercase tracking-widest">Slots Pragmatic Play</h3>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {['Gates of Olympus', 'Sweet Bonanza', 'Sugar Rush', 'Wolf Gold'].map((game, i) => (
                    <motion.div 
                      whileHover={{ 
                        scale: 1.05, 
                        y: -8,
                        borderColor: 'rgba(16, 185, 129, 0.5)',
                        boxShadow: '0 20px 25px -5px rgba(16, 185, 129, 0.1)'
                      }} 
                      whileTap={{ scale: 0.95 }} 
                      key={game} 
                      className="aspect-[3/4] bg-zinc-900 rounded-2xl border border-zinc-800 overflow-hidden group relative cursor-pointer transition-colors duration-300"
                    >
                      <img 
                        src={`https://picsum.photos/seed/pragmatic${i}/400/600`} 
                        alt={game} 
                        className="w-full h-full object-cover opacity-60 group-hover:opacity-100 group-hover:scale-110 transition-all duration-500"
                        referrerPolicy="no-referrer"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-zinc-950 to-transparent flex flex-col justify-end p-4">
                        <span className="text-[10px] font-bold text-emerald-500 uppercase">Pragmatic Play</span>
                        <h4 className="font-bold">{game}</h4>
                        <button className="mt-2 bg-emerald-500 text-zinc-950 text-xs font-bold py-2 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity">Jogar Agora</button>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </motion.section>

              {/* Evolution Live Casino */}
              <motion.section variants={itemVariants} className="space-y-4">
                <div className="flex items-center gap-2 border-l-4 border-emerald-500 pl-4">
                  <h3 className="text-xl font-bold uppercase tracking-widest">Cassino ao Vivo Evolution</h3>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {['Crazy Time', 'Lightning Roulette', 'Monopoly Live', 'Blackjack VIP'].map((game, i) => (
                    <motion.div 
                      whileHover={{ 
                        scale: 1.02, 
                        y: -5,
                        borderColor: 'rgba(16, 185, 129, 0.5)',
                        boxShadow: '0 20px 25px -5px rgba(16, 185, 129, 0.1)'
                      }} 
                      whileTap={{ scale: 0.98 }} 
                      key={game} 
                      className="aspect-video bg-zinc-900 rounded-2xl border border-zinc-800 overflow-hidden group relative cursor-pointer transition-colors duration-300"
                    >
                      <img 
                        src={`https://picsum.photos/seed/evolution${i}/800/450`} 
                        alt={game} 
                        className="w-full h-full object-cover opacity-60 group-hover:opacity-100 group-hover:scale-110 transition-all duration-500"
                        referrerPolicy="no-referrer"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-zinc-950 to-transparent flex flex-col justify-end p-6">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="w-2 h-2 bg-red-500 rounded-full animate-pulse" />
                          <span className="text-[10px] font-bold text-red-500 uppercase">Ao Vivo</span>
                        </div>
                        <span className="text-[10px] font-bold text-emerald-500 uppercase">Evolution Gaming</span>
                        <h4 className="text-2xl font-bold">{game}</h4>
                        <button className="mt-4 bg-emerald-500 text-zinc-950 text-sm font-bold py-3 px-6 rounded-xl opacity-0 group-hover:opacity-100 transition-all transform translate-y-2 group-hover:translate-y-0">Entrar na Sala</button>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </motion.section>
            </motion.div>
          )}

          {activeTab === 'bets' && (
            <motion.div 
              key="bets"
              variants={tabVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
              className="space-y-8"
            >
              <motion.div variants={itemVariants} className="flex items-center justify-between">
                <div className="space-y-1">
                  <h2 className="text-3xl font-bold italic uppercase tracking-tighter">Palpites do Dia</h2>
                  <p className="text-zinc-400 text-sm">Jogos atualizados em tempo real para você lucrar.</p>
                </div>
                {profile?.role === 'admin' && (
                  <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} onClick={() => setActiveTab('admin')} className="flex items-center gap-2 bg-zinc-800 px-4 py-2 rounded-xl text-sm font-bold">
                    <Plus className="w-4 h-4" /> Criar Evento
                  </motion.button>
                )}
              </motion.div>

              {/* Featured Matches */}
              <motion.div variants={itemVariants} className="grid grid-cols-1 gap-4">
                {[
                  { id: 'f1', title: 'Flamengo vs Palmeiras', desc: 'Brasileirão Série A - Rodada 12', odds: 1.95, time: '20:00', league: 'Brasileirão' },
                  { id: 'f2', title: 'Real Madrid vs Barcelona', desc: 'La Liga - El Clásico', odds: 2.10, time: '16:00', league: 'La Liga' },
                  { id: 'f3', title: 'Manchester City vs Arsenal', desc: 'Premier League - Decisão de Título', odds: 1.85, time: '14:30', league: 'Premier League' }
                ].map(match => (
                  <FeaturedMatch key={match.id} match={match} onBet={(m, s) => placeBet(m as any, s)} />
                ))}
              </motion.div>

              <motion.div variants={itemVariants} className="space-y-4">
                <h3 className="text-xl font-bold uppercase tracking-widest border-l-4 border-emerald-500 pl-4">Outros Eventos</h3>
                {events.length === 0 ? (
                  <div className="p-12 text-center text-zinc-500 border-2 border-dashed border-zinc-800 rounded-3xl">
                    Nenhum outro evento ativo no momento.
                  </div>
                ) : (
                  events.map(event => (
                    <motion.div whileHover={{ scale: 1.01 }} key={event.id} className="bg-zinc-900 border border-zinc-800 p-6 rounded-3xl flex flex-col md:flex-row items-center justify-between gap-6 hover:border-emerald-500/30 transition-all">
                      <div className="space-y-1 w-full md:w-auto">
                        <div className="flex items-center gap-2">
                          <span className={cn(
                            "text-[10px] font-bold px-2 py-0.5 rounded uppercase",
                            event.status === 'open' ? "bg-emerald-500/10 text-emerald-500" : "bg-zinc-800 text-zinc-500"
                          )}>
                            {event.status === 'open' ? 'Aberto' : 'Encerrado'}
                          </span>
                        </div>
                        <h4 className="text-xl font-bold">{event.title}</h4>
                        <p className="text-zinc-400 text-sm">{event.description}</p>
                      </div>
                      <div className="flex items-center gap-6 w-full md:w-auto justify-between md:justify-end">
                        <div className="flex gap-2">
                          <BetOption label="Casa" odds={event.odds} onClick={() => placeBet(event, 'Casa')} />
                          <BetOption label="X" odds={3.20} onClick={() => placeBet(event, 'Empate')} />
                          <BetOption label="Fora" odds={event.odds + 1.2} onClick={() => placeBet(event, 'Fora')} />
                        </div>
                        <motion.button 
                          whileHover={{ scale: 1.05 }}
                          whileTap={{ scale: 0.95 }}
                          onClick={() => placeBet(event, 'Casa')}
                          className="bg-emerald-500 text-zinc-950 font-bold px-8 py-3 rounded-xl hover:bg-emerald-400 transition-colors"
                        >
                          Apostar
                        </motion.button>
                      </div>
                    </motion.div>
                  ))
                )}
              </motion.div>

              {/* Histórico de Apostas */}
              <motion.div variants={itemVariants} className="space-y-4 pt-8 border-t border-zinc-800">
                <h3 className="text-xl font-bold uppercase tracking-widest border-l-4 border-emerald-500 pl-4">Meu Histórico de Apostas</h3>
                
                {userBets.length > 0 && (
                  <div className="flex flex-wrap gap-4 items-end bg-zinc-900/50 p-6 rounded-3xl border border-zinc-800">
                    <div className="space-y-2">
                      <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest ml-1">Status</label>
                      <select 
                        value={betStatusFilter}
                        onChange={(e) => setBetStatusFilter(e.target.value as any)}
                        className="w-full bg-zinc-800 border border-zinc-700 rounded-xl px-4 py-2 text-sm focus:outline-none focus:border-emerald-500 transition-colors"
                      >
                        <option value="all">Todos</option>
                        <option value="pending">Pendente</option>
                        <option value="won">Ganhou</option>
                        <option value="lost">Perdeu</option>
                      </select>
                    </div>
                    <div className="space-y-2">
                      <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest ml-1">De</label>
                      <input 
                        type="date"
                        value={betStartDate}
                        onChange={(e) => setBetStartDate(e.target.value)}
                        className="w-full bg-zinc-800 border border-zinc-700 rounded-xl px-4 py-2 text-sm focus:outline-none focus:border-emerald-500 transition-colors"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest ml-1">Até</label>
                      <input 
                        type="date"
                        value={betEndDate}
                        onChange={(e) => setBetEndDate(e.target.value)}
                        className="w-full bg-zinc-800 border border-zinc-700 rounded-xl px-4 py-2 text-sm focus:outline-none focus:border-emerald-500 transition-colors"
                      />
                    </div>
                    <button 
                      onClick={() => {
                        setBetStatusFilter('all');
                        setBetStartDate('');
                        setBetEndDate('');
                      }}
                      className="text-zinc-500 hover:text-zinc-300 text-xs font-bold uppercase tracking-widest pb-3"
                    >
                      Limpar Filtros
                    </button>
                  </div>
                )}

                {userBets.length === 0 ? (
                  <div className="p-12 text-center text-zinc-500 border-2 border-dashed border-zinc-800 rounded-3xl">
                    Você ainda não fez nenhuma aposta.
                  </div>
                ) : filteredBets.length === 0 ? (
                  <div className="p-12 text-center text-zinc-500 border-2 border-dashed border-zinc-800 rounded-3xl">
                    Nenhuma aposta encontrada com os filtros selecionados.
                  </div>
                ) : (
                  <div className="bg-zinc-900 border border-zinc-800 rounded-3xl overflow-hidden">
                    <table className="w-full text-left">
                      <thead className="bg-zinc-800/50 text-zinc-400 text-xs uppercase tracking-widest">
                        <tr>
                          <th className="px-6 py-4">Evento</th>
                          <th className="px-6 py-4">Aposta</th>
                          <th className="px-6 py-4">Odd</th>
                          <th className="px-6 py-4">Resultado</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-800">
                        {filteredBets.map((bet, i) => (
                          <motion.tr 
                            initial={{ opacity: 0, x: -20 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: i * 0.05 }}
                            key={bet.id} 
                            className="hover:bg-zinc-800/30 transition-colors"
                          >
                            <td className="px-6 py-4">
                              <div className="font-bold">{bet.eventTitle || 'Evento Desconhecido'}</div>
                              <div className="text-xs text-zinc-500">Palpite: {bet.prediction}</div>
                            </td>
                            <td className="px-6 py-4 font-mono">R$ {bet.amount.toFixed(2)}</td>
                            <td className="px-6 py-4 font-mono text-emerald-500">{bet.odds.toFixed(2)}x</td>
                            <td className="px-6 py-4">
                              <span className={cn(
                                "px-2 py-1 rounded text-xs font-bold uppercase",
                                bet.status === 'won' ? "bg-emerald-500/10 text-emerald-500" :
                                bet.status === 'lost' ? "bg-red-500/10 text-red-500" :
                                "bg-zinc-800 text-zinc-400"
                              )}>
                                {bet.status === 'won' ? 'Ganhou' : bet.status === 'lost' ? 'Perdeu' : 'Pendente'}
                              </span>
                            </td>
                          </motion.tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </motion.div>
            </motion.div>
          )}

          {activeTab === 'ranking' && (
            <motion.div 
              key="ranking"
              variants={tabVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
              className="space-y-8"
            >
              <motion.div variants={itemVariants} className="text-center space-y-2">
                <h2 className="text-4xl font-bold italic uppercase text-emerald-500 tracking-tighter">Hall da Fama</h2>
                <p className="text-zinc-400">Suba de nível e ganhe prêmios exclusivos!</p>
              </motion.div>

              <motion.div variants={itemVariants} className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <PrizeCard level={10} prize="R$ 50,00 Bônus" icon={<Star className="text-yellow-500" />} />
                <PrizeCard level={25} prize="R$ 200,00 Bônus" icon={<Trophy className="text-emerald-500" />} />
                <PrizeCard level={50} prize="iPhone 15 Pro Max" icon={<ShieldCheck className="text-blue-500" />} />
              </motion.div>

              <motion.div variants={itemVariants} className="bg-zinc-900 border border-zinc-800 rounded-3xl overflow-hidden">
                <table className="w-full text-left">
                  <thead className="bg-zinc-800/50 text-zinc-400 text-xs uppercase tracking-widest">
                    <tr>
                      <th className="px-6 py-4">Posição</th>
                      <th className="px-6 py-4">Apostador</th>
                      <th className="px-6 py-4">Nível</th>
                      <th className="px-6 py-4">Pontos</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-800">
                    {rankings.map((r, i) => (
                      <motion.tr 
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: i * 0.05 }}
                        key={r.uid} 
                        className={cn("hover:bg-zinc-800/30 transition-colors", r.uid === user.uid && "bg-emerald-500/5")}
                      >
                        <td className="px-6 py-4 font-mono font-bold">
                          {i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `#${i + 1}`}
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-zinc-800 flex items-center justify-center text-xs font-bold">
                              {r.displayName?.[0]}
                            </div>
                            <span className="font-bold">{r.displayName}</span>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <span className="bg-zinc-800 px-2 py-1 rounded text-xs font-bold">LVL {r.level}</span>
                        </td>
                        <td className="px-6 py-4 font-mono text-emerald-500 font-bold">{r.points} pts</td>
                      </motion.tr>
                    ))}
                  </tbody>
                </table>
              </motion.div>
            </motion.div>
          )}

          {activeTab === 'crash' && (
            <CrashGame profile={profile} onUpdateBalance={updateBalance} showToast={showToast} checkLossLimit={checkLossLimit} onWin={(a, m) => recordWin('Crash', a, m)} />
          )}

          {activeTab === 'double' && (
            <DoubleGame profile={profile} onUpdateBalance={updateBalance} showToast={showToast} checkLossLimit={checkLossLimit} onWin={(a, m) => recordWin('Double', a, m)} />
          )}

          {activeTab === 'mines' && (
            <MinesGame profile={profile} onUpdateBalance={updateBalance} showToast={showToast} checkLossLimit={checkLossLimit} onWin={(a, m) => recordWin('Mines', a, m)} />
          )}

          {activeTab === 'plinko' && (
            <PlinkoGame profile={profile} onUpdateBalance={updateBalance} showToast={showToast} checkLossLimit={checkLossLimit} onWin={(a, m) => recordWin('Plinko', a, m)} />
          )}

          {activeTab === 'slots' && (
            <SlotsSection showToast={showToast} onWin={(a, m) => recordWin('Slots', a, m)} />
          )}

          {activeTab === 'admin' && profile?.role === 'admin' && (
            <AdminPanel onBack={() => setActiveTab('home')} events={events} showToast={showToast} />
          )}

          {activeTab === 'profile' && (
            <ProfilePanel 
              profile={profile} 
              user={user} 
              showToast={showToast} 
              setVerificationStep={setVerificationStep} 
              setShowDepositModal={setShowDepositModal}
              deposits={deposits}
              withdrawals={withdrawals}
            />
          )}

          {activeTab === 'affiliate' && (
            <AffiliateSection profile={profile} showToast={showToast} />
          )}
        </AnimatePresence>
        </div>
      </main>

      <Footer />

      {/* Mobile Bottom Nav */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-50 bg-[#050505]/80 backdrop-blur-2xl border-t border-white/5 px-4 py-3 flex items-center justify-between">
        <MobileNavLink active={activeTab === 'home'} onClick={() => setActiveTab('home')} icon={<Menu />} label="Menu" />
        <MobileNavLink active={activeTab === 'bets'} onClick={() => setActiveTab('bets')} icon={<Swords />} label="Esportes" />
        <MobileNavLink active={activeTab === 'ranking'} onClick={() => setActiveTab('ranking')} icon={<Crown />} label="Club Vip" />
        <MobileNavLink active={activeTab === 'slots'} onClick={() => setActiveTab('slots')} icon={<Gamepad />} label="Cassino" />
        <MobileNavLink active={activeTab === 'admin'} onClick={() => setActiveTab('admin')} icon={<MonitorPlay />} label="Ao vivo" />
        <MobileNavLink active={activeTab === 'profile'} onClick={() => setActiveTab('profile')} icon={<User />} label="Conta" />
      </nav>

      <GlobalChat profile={profile} showToast={showToast} />
      <SupportButton showToast={showToast} />

      {/* Withdraw Modal */}
      <AnimatePresence>
        {showWithdrawModal && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-zinc-950/80 backdrop-blur-sm"
          >
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              transition={{ type: "spring", stiffness: 300, damping: 25 }}
              className="bg-zinc-900 border border-zinc-800 w-full max-w-md p-8 rounded-[2.5rem] space-y-6 relative"
            >
              <button onClick={() => setShowWithdrawModal(false)} className="absolute top-6 right-6 text-zinc-500 hover:text-white transition-colors">
                <Plus className="rotate-45 w-6 h-6" />
              </button>
              
              <div className="text-center space-y-2">
                <div className="w-16 h-16 bg-emerald-500/10 rounded-2xl flex items-center justify-center mx-auto mb-4">
                  <Wallet className="w-8 h-8 text-emerald-500" />
                </div>
                <h2 className="text-3xl font-bold italic uppercase tracking-tighter">Sacar Saldo</h2>
                <p className="text-zinc-400 text-sm">Transferência via PIX instantânea.</p>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest ml-1">Valor do Saque (Min R$ 20)</label>
                  <div className="relative mt-1">
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 font-bold text-zinc-500">R$</span>
                    <input 
                      type="number" 
                      value={withdrawAmount}
                      onChange={e => setWithdrawAmount(e.target.value)}
                      placeholder="0,00"
                      className="w-full bg-zinc-800 border border-zinc-700 rounded-2xl p-4 pl-12 focus:outline-none focus:border-emerald-500 transition-colors font-mono font-bold"
                    />
                  </div>
                </div>
                <div>
                  <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest ml-1">Chave PIX (CPF/E-mail/Tel)</label>
                  <input 
                    type="text" 
                    value={pixKey}
                    onChange={e => setPixKey(e.target.value)}
                    placeholder="Sua chave aqui"
                    className="w-full bg-zinc-800 border border-zinc-700 rounded-2xl p-4 mt-1 focus:outline-none focus:border-emerald-500 transition-colors font-bold"
                  />
                </div>

                {showWithdrawVerification && (
                  <motion.div 
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    className="space-y-2 pt-4 border-t border-zinc-800"
                  >
                    <label className="text-[10px] font-bold text-emerald-500 uppercase tracking-widest ml-1 flex items-center gap-1">
                      <ShieldCheck className="w-3 h-3" /> Código de Verificação (Enviado ao E-mail)
                    </label>
                    <input 
                      type="text" 
                      maxLength={6}
                      value={inputWithdrawalCode}
                      onChange={e => setInputWithdrawalCode(e.target.value)}
                      placeholder="000000"
                      className="w-full bg-emerald-500/10 border border-emerald-500/30 rounded-2xl p-4 mt-1 focus:outline-none focus:border-emerald-500 transition-colors font-mono font-bold text-center tracking-[0.5em] text-emerald-500"
                    />
                    <p className="text-[9px] text-zinc-500 text-center italic">Saques acima de R$ 500,00 exigem confirmação extra por segurança.</p>
                  </motion.div>
                )}
              </div>

              <div className="bg-zinc-800/50 p-4 rounded-2xl border border-zinc-800 flex items-center justify-between">
                <span className="text-xs text-zinc-400">Saldo Disponível:</span>
                <span className="font-mono font-bold text-emerald-500">R$ {profile?.balance.toFixed(2)}</span>
              </div>

              <motion.button 
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={handleWithdraw}
                disabled={isWithdrawing}
                className="w-full bg-emerald-500 text-zinc-950 font-bold py-5 rounded-2xl hover:bg-emerald-400 transition-all shadow-lg shadow-emerald-500/20 uppercase tracking-widest flex items-center justify-center gap-2"
              >
                {isWithdrawing ? <RefreshCw className="animate-spin w-5 h-5" /> : <ArrowDownToLine className="w-5 h-5" />}
                {isWithdrawing ? "Processando..." : "Confirmar Saque"}
              </motion.button>
              
              <p className="text-[10px] text-zinc-500 text-center uppercase tracking-widest">Processamento em até 24 horas úteis</p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Deposit Modal */}
      <AnimatePresence>
        {showDepositModal && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-zinc-950/80 backdrop-blur-sm"
          >
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              transition={{ type: "spring", stiffness: 300, damping: 25 }}
              className="bg-zinc-900 border border-zinc-800 w-full max-w-md p-8 rounded-[2.5rem] space-y-6 relative"
            >
              <button onClick={() => setShowDepositModal(false)} className="absolute top-6 right-6 text-zinc-500 hover:text-white transition-colors">
                <Plus className="rotate-45 w-6 h-6" />
              </button>
              
              <div className="text-center space-y-2">
                <div className="w-16 h-16 bg-emerald-500/10 rounded-2xl flex items-center justify-center mx-auto mb-4">
                  <Plus className="w-8 h-8 text-emerald-500" />
                </div>
                <h2 className="text-3xl font-bold italic uppercase tracking-tighter">Depositar Fundos</h2>
                <p className="text-zinc-400 text-sm">Adicione saldo à sua conta instantaneamente.</p>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest ml-1">Valor do Depósito (Min R$ 10)</label>
                  <div className="relative mt-1">
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 font-bold text-zinc-500">R$</span>
                    <input 
                      type="number" 
                      value={depositAmount}
                      onChange={e => setDepositAmount(e.target.value)}
                      placeholder="0,00"
                      className="w-full bg-zinc-800 border border-zinc-700 rounded-2xl p-4 pl-12 focus:outline-none focus:border-emerald-500 transition-colors font-mono font-bold"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest ml-1">Método de Pagamento</label>
                  <div className="grid grid-cols-3 gap-2 mt-1">
                    <button 
                      onClick={() => setDepositMethod('pix')}
                      className={cn(
                        "p-3 rounded-xl border font-bold text-xs transition-all flex flex-col items-center gap-1",
                        depositMethod === 'pix' ? "bg-emerald-500/10 border-emerald-500 text-emerald-500" : "bg-zinc-800 border-zinc-700 text-zinc-400 hover:border-zinc-600"
                      )}
                    >
                      <QrCode className="w-4 h-4" />
                      PIX
                    </button>
                    <button 
                      onClick={() => setDepositMethod('card')}
                      className={cn(
                        "p-3 rounded-xl border font-bold text-xs transition-all flex flex-col items-center gap-1",
                        depositMethod === 'card' ? "bg-emerald-500/10 border-emerald-500 text-emerald-500" : "bg-zinc-800 border-zinc-700 text-zinc-400 hover:border-zinc-600"
                      )}
                    >
                      <CreditCard className="w-4 h-4" />
                      Cartão
                    </button>
                    <button 
                      onClick={() => setDepositMethod('crypto')}
                      className={cn(
                        "p-3 rounded-xl border font-bold text-xs transition-all flex flex-col items-center gap-1",
                        depositMethod === 'crypto' ? "bg-emerald-500/10 border-emerald-500 text-emerald-500" : "bg-zinc-800 border-zinc-700 text-zinc-400 hover:border-zinc-600"
                      )}
                    >
                      <Bitcoin className="w-4 h-4" />
                      Crypto
                    </button>
                  </div>
                </div>
              </div>

              <motion.button 
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={handleDeposit}
                disabled={isDepositing}
                className="w-full bg-emerald-500 text-zinc-950 font-bold py-5 rounded-2xl hover:bg-emerald-400 transition-all shadow-lg shadow-emerald-500/20 uppercase tracking-widest flex items-center justify-center gap-2"
              >
                {isDepositing ? <RefreshCw className="animate-spin w-5 h-5" /> : <Plus className="w-5 h-5" />}
                {isDepositing ? "Processando..." : "Confirmar Depósito"}
              </motion.button>
              
              <p className="text-[10px] text-zinc-500 text-center uppercase tracking-widest">Crédito imediato após confirmação</p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Toast Notification */}
      <AnimatePresence>
        {toast && (
          <motion.div 
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 50 }}
            className={cn(
              "fixed bottom-24 left-1/2 -translate-x-1/2 z-[100] px-6 py-3 rounded-2xl shadow-2xl flex items-center gap-2 font-bold",
              toast.type === 'success' ? "bg-emerald-500 text-zinc-950" : "bg-red-500 text-white"
            )}
          >
            {toast.type === 'success' ? <CheckCircle2 className="w-5 h-5" /> : <AlertCircle className="w-5 h-5" />}
            {toast.message}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Navigation Bar */}
      <nav className="fixed bottom-0 left-0 right-0 bg-[#050505]/90 backdrop-blur-2xl border-t border-white/5 px-4 py-3 flex items-center justify-around z-[100] lg:hidden">
        <NavButton active={activeTab === 'home'} onClick={() => setActiveTab('home')} icon={<Gamepad2 />} label="Início" />
        <NavButton active={activeTab === 'slots'} onClick={() => setActiveTab('slots')} icon={<LayoutGrid />} label="Slots" />
        <NavButton active={activeTab === 'crash'} onClick={() => setActiveTab('crash')} icon={<TrendingUp />} label="Crash" />
        <NavButton active={activeTab === 'double'} onClick={() => setActiveTab('double')} icon={<Dices />} label="Double" />
        <NavButton active={activeTab === 'profile'} onClick={() => setActiveTab('profile')} icon={<User />} label="Perfil" />
      </nav>
    </div>
  );
}

function SidebarLink({ active, onClick, icon, label }: { active: boolean, onClick: () => void, icon: React.ReactNode, label: string }) {
  return (
    <motion.button 
      whileHover={{ scale: 1.02, x: 5 }}
      whileTap={{ scale: 0.98 }}
      onClick={onClick}
      className={cn(
        "w-full flex items-center gap-4 px-4 py-3 rounded-xl transition-all font-bold text-sm group",
        active ? "bg-[#00ff00] text-black shadow-lg shadow-[#00ff00]/20" : "text-zinc-500 hover:text-zinc-300 hover:bg-zinc-900/50"
      )}
    >
      <div className={cn(
        "p-1.5 rounded-lg transition-colors",
        active ? "bg-black/10" : "group-hover:bg-zinc-800"
      )}>
        {React.cloneElement(icon as React.ReactElement<any>, { className: "w-5 h-5" })}
      </div>
      <span className="tracking-tight">{label}</span>
      {active && (
        <motion.div 
          layoutId="sidebar-active" 
          className="ml-auto w-1.5 h-1.5 bg-black rounded-full" 
        />
      )}
    </motion.button>
  );
}

function MobileNavLink({ active, onClick, icon, label }: { active: boolean, onClick: () => void, icon: React.ReactNode, label: string }) {
  return (
    <button 
      onClick={onClick}
      className={cn(
        "flex flex-col items-center gap-1 transition-all flex-1",
        active ? "text-emerald-500" : "text-zinc-500"
      )}
    >
      <span className={cn("w-5 h-5 transition-transform", active && "scale-110")}>
        {React.cloneElement(icon as React.ReactElement<any>, { className: "w-5 h-5" })}
      </span>
      <span className="text-[9px] font-bold uppercase tracking-tighter">{label}</span>
    </button>
  );
}

function NavButton({ active, onClick, icon, label }: { active: boolean, onClick: () => void, icon: React.ReactNode, label: string }) {
  return (
    <motion.button 
      whileHover={{ scale: 1.1 }}
      whileTap={{ scale: 0.9 }}
      onClick={onClick}
      className={cn(
        "flex flex-col items-center gap-1 transition-all flex-1",
        active ? "text-[#00ff00]" : "text-zinc-500 hover:text-zinc-300"
      )}
    >
      <div className={cn(
        "p-2 rounded-2xl transition-all relative", 
        active && "bg-[#00ff00]/10 shadow-[0_0_20px_rgba(0,255,0,0.1)]"
      )}>
        {active && (
          <motion.div 
            layoutId="nav-active" 
            className="absolute inset-0 bg-[#00ff00]/5 rounded-2xl border border-[#00ff00]/20" 
          />
        )}
        {React.cloneElement(icon as React.ReactElement<any>, { className: "w-6 h-6 relative z-10" })}
      </div>
      <span className="text-[9px] font-black uppercase tracking-tighter">{label}</span>
    </motion.button>
  );
}

function ChecklistItem({ icon, label, status }: { icon: React.ReactNode, label: string, status: 'done' | 'pending' }) {
  return (
    <motion.div 
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      className="flex items-center justify-between p-4 bg-zinc-800/50 rounded-2xl border border-zinc-800"
    >
      <div className="flex items-center gap-3">
        <div className={cn("p-2 rounded-lg", status === 'done' ? "bg-emerald-500/20 text-emerald-500" : "bg-zinc-700 text-zinc-400")}>
          {icon}
        </div>
        <span className={cn("font-bold", status === 'done' ? "text-zinc-100" : "text-zinc-500")}>{label}</span>
      </div>
      {status === 'done' ? (
        <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring" }}>
          <CheckCircle2 className="text-emerald-500 w-5 h-5" />
        </motion.div>
      ) : (
        <AlertCircle className="text-amber-500 w-5 h-5" />
      )}
    </motion.div>
  );
}

function GlobalChat({ profile, showToast }: { profile: UserProfile | null, showToast: (m: string, t?: 'success' | 'error') => void }) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!profile) return;
    const q = query(collection(db, 'chat_messages'), orderBy('createdAt', 'desc'), limit(50));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const msgs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as ChatMessage)).reverse();
      setMessages(msgs);
      setTimeout(() => {
        if (scrollRef.current) {
          scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
        }
      }, 100);
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'chat_messages'));
    return () => unsubscribe();
  }, [profile]);

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile || !newMessage.trim()) return;
    
    if (newMessage.length > 200) return showToast("Mensagem muito longa", "error");

    try {
      await addDoc(collection(db, 'chat_messages'), {
        userId: profile.uid,
        displayName: profile.displayName,
        photoURL: profile.photoURL,
        text: newMessage.trim(),
        role: profile.role,
        level: profile.level,
        createdAt: serverTimestamp()
      });
      setNewMessage('');
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <>
      {/* Chat Toggle Button */}
      <button 
        onClick={() => setIsOpen(!isOpen)}
        className="fixed bottom-6 right-6 z-50 w-14 h-14 bg-emerald-500 text-zinc-950 rounded-full shadow-2xl shadow-emerald-500/20 flex items-center justify-center hover:scale-110 active:scale-95 transition-all"
      >
        {isOpen ? <Plus className="rotate-45" /> : <MessageCircle />}
      </button>

      {/* Chat Window */}
      <AnimatePresence>
        {isOpen && (
          <motion.div 
            initial={{ opacity: 0, x: 100, scale: 0.9 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: 100, scale: 0.9 }}
            className="fixed bottom-24 right-6 z-50 w-[350px] h-[500px] bg-zinc-900 border border-zinc-800 rounded-[2.5rem] shadow-2xl flex flex-col overflow-hidden"
          >
            <div className="p-4 border-b border-zinc-800 bg-zinc-900/50 backdrop-blur-xl flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
                <h3 className="text-xs font-black uppercase tracking-widest text-zinc-100">Chat Global</h3>
              </div>
              <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">{messages.length} Online</span>
            </div>

            <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-4 no-scrollbar">
              {messages.map((msg) => (
                <div key={msg.id} className="flex gap-3">
                  <img 
                    src={msg.photoURL || `https://ui-avatars.com/api/?name=${msg.displayName}&background=random`} 
                    alt="" 
                    className="w-8 h-8 rounded-xl shrink-0 border border-zinc-800"
                    referrerPolicy="no-referrer"
                  />
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className={cn(
                        "text-[10px] font-black uppercase tracking-tighter",
                        msg.role === 'admin' ? "text-red-500" : "text-emerald-500"
                      )}>
                        {msg.displayName}
                      </span>
                      <span className="text-[8px] font-bold bg-zinc-800 px-1.5 py-0.5 rounded-md text-zinc-500">LVL {msg.level}</span>
                    </div>
                    <p className="text-xs text-zinc-300 leading-relaxed bg-zinc-800/50 p-2 rounded-2xl rounded-tl-none border border-zinc-800/50">
                      {msg.text}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            <form onSubmit={sendMessage} className="p-4 bg-zinc-950/50 border-t border-zinc-800">
              <div className="relative">
                <input 
                  type="text" 
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  placeholder="Digite sua mensagem..."
                  className="w-full bg-zinc-900 border border-zinc-800 rounded-2xl p-3 pr-12 text-xs focus:outline-none focus:border-emerald-500 transition-colors"
                />
                <button 
                  type="submit"
                  className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 bg-emerald-500 text-zinc-950 rounded-xl flex items-center justify-center hover:bg-emerald-400 transition-colors"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

function AffiliateSection({ profile, showToast }: { profile: UserProfile | null, showToast: (m: string, t?: 'success' | 'error') => void }) {
  const referralLink = `${window.location.origin}?ref=${profile?.uid}`;

  const copyLink = () => {
    navigator.clipboard.writeText(referralLink);
    showToast("Link de indicação copiado!", "success");
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div className="bg-zinc-900 border border-zinc-800 rounded-[3rem] p-8 md:p-12 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-500/10 blur-[100px] -mr-32 -mt-32" />
        <div className="relative z-10 space-y-6">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 bg-emerald-500 rounded-3xl flex items-center justify-center shadow-2xl shadow-emerald-500/20">
              <Gift className="w-8 h-8 text-zinc-950" />
            </div>
            <div>
              <h2 className="text-4xl font-black italic uppercase tracking-tighter">Programa de Afiliados</h2>
              <p className="text-zinc-500 text-xs font-bold uppercase tracking-widest">Ganhe dinheiro convidando seus amigos</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-zinc-950 border border-zinc-800 p-6 rounded-3xl space-y-2">
              <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">Comissão por Depósito</p>
              <p className="text-3xl font-black text-emerald-500">10%</p>
            </div>
            <div className="bg-zinc-950 border border-zinc-800 p-6 rounded-3xl space-y-2">
              <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">Bônus de Cadastro</p>
              <p className="text-3xl font-black text-emerald-500">R$ 5,00</p>
            </div>
            <div className="bg-zinc-950 border border-zinc-800 p-6 rounded-3xl space-y-2">
              <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">Total Ganhos</p>
              <p className="text-3xl font-black text-emerald-500">R$ 0,00</p>
            </div>
          </div>

          <div className="space-y-4">
            <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest ml-1">Seu Link de Indicação</label>
            <div className="flex gap-4">
              <div className="flex-1 bg-zinc-950 border border-zinc-800 rounded-2xl p-4 font-mono text-sm text-zinc-400 truncate">
                {referralLink}
              </div>
              <button 
                onClick={copyLink}
                className="bg-emerald-500 text-zinc-950 font-black px-8 rounded-2xl hover:bg-emerald-400 transition-all uppercase tracking-widest text-xs"
              >
                Copiar
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="bg-zinc-900 border border-zinc-800 rounded-[2.5rem] p-8 space-y-6">
          <h3 className="text-xl font-black italic uppercase tracking-tighter">Como funciona?</h3>
          <div className="space-y-4">
            {[
              { step: 1, text: "Compartilhe seu link exclusivo com amigos e familiares." },
              { step: 2, text: "Eles se cadastram e fazem o primeiro depósito na plataforma." },
              { step: 3, text: "Você recebe 10% de cada depósito que eles fizerem, para SEMPRE!" }
            ].map((item) => (
              <div key={item.step} className="flex gap-4 items-start">
                <div className="w-8 h-8 bg-zinc-800 rounded-xl flex items-center justify-center shrink-0 text-emerald-500 font-bold">{item.step}</div>
                <p className="text-sm text-zinc-400 leading-relaxed">{item.text}</p>
              </div>
            ))}
          </div>
        </div>
        <div className="bg-zinc-900 border border-zinc-800 rounded-[2.5rem] p-8 space-y-6">
          <h3 className="text-xl font-black italic uppercase tracking-tighter">Estatísticas</h3>
          <div className="space-y-4">
            <div className="flex justify-between items-center p-4 bg-zinc-950 rounded-2xl border border-zinc-800">
              <span className="text-xs font-bold text-zinc-500 uppercase tracking-widest">Cliques no Link</span>
              <span className="text-lg font-black text-zinc-100">0</span>
            </div>
            <div className="flex justify-between items-center p-4 bg-zinc-950 rounded-2xl border border-zinc-800">
              <span className="text-xs font-bold text-zinc-500 uppercase tracking-widest">Cadastros Ativos</span>
              <span className="text-lg font-black text-zinc-100">0</span>
            </div>
            <div className="flex justify-between items-center p-4 bg-zinc-950 rounded-2xl border border-zinc-800">
              <span className="text-xs font-bold text-zinc-500 uppercase tracking-widest">Conversão</span>
              <span className="text-lg font-black text-zinc-100">0%</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function RecentWinsTicker() {
  const [wins, setWins] = useState<any[]>([]);

  useEffect(() => {
    // Listen to real wins from Firestore
    const q = query(collection(db, 'recent_wins'), orderBy('createdAt', 'desc'), limit(15));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const realWins = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      
      if (realWins.length > 0) {
        setWins(realWins);
      } else {
        // Fallback to mock data if no real wins yet
        const names = ['a***r', 't***a', '3***6', 'b***r', 'c***r', 'f***d', 'g***h', 'm***n', 'k***l', 'p***o'];
        const games = ['Crash', 'Double', 'Mines', 'Slots', 'Plinko'];
        const mockWins = Array.from({ length: 10 }).map((_, i) => ({
          id: `mock-${i}`,
          displayName: names[Math.floor(Math.random() * names.length)],
          amount: parseFloat((Math.random() * 500 + 10).toFixed(2)),
          gameType: games[Math.floor(Math.random() * games.length)],
          multiplier: parseFloat((Math.random() * 5 + 1.1).toFixed(2))
        }));
        setWins(mockWins);
      }
    }, (error) => {
      console.error("Error fetching recent wins:", error);
    });

    return () => unsubscribe();
  }, []);

  return (
    <div className="w-full overflow-hidden bg-zinc-900/50 border-y border-white/5 py-2">
      <div className="flex gap-4 animate-marquee whitespace-nowrap">
        {wins.map((win) => (
          <div key={win.id} className="inline-flex items-center gap-2 bg-zinc-950/50 border border-white/5 px-3 py-1.5 rounded-full">
            <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
            <span className="text-[10px] font-black text-zinc-100 uppercase tracking-tighter">{win.displayName}</span>
            <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">ganhou</span>
            <span className="text-[10px] font-black text-emerald-500 uppercase tracking-tighter">R$ {win.amount.toFixed(2)}</span>
            <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">em</span>
            <span className="text-[10px] font-black text-zinc-100 uppercase tracking-tighter">{win.gameType}</span>
            <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">({win.multiplier.toFixed(2)}x)</span>
          </div>
        ))}
        {/* Duplicate for seamless loop */}
        {wins.map((win) => (
          <div key={`${win.id}-dup`} className="inline-flex items-center gap-2 bg-zinc-950/50 border border-white/5 px-3 py-1.5 rounded-full">
            <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
            <span className="text-[10px] font-black text-zinc-100 uppercase tracking-tighter">{win.displayName}</span>
            <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">ganhou</span>
            <span className="text-[10px] font-black text-emerald-500 uppercase tracking-tighter">R$ {win.amount.toFixed(2)}</span>
            <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">em</span>
            <span className="text-[10px] font-black text-zinc-100 uppercase tracking-tighter">{win.gameType}</span>
            <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">({win.multiplier.toFixed(2)}x)</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function Footer() {
  return (
    <footer className="mt-20 border-t border-zinc-900 bg-zinc-950/50 pt-16 pb-8 px-6">
      <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-4 gap-12 mb-16">
        <div className="space-y-6">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-emerald-500 rounded-lg flex items-center justify-center">
              <Gamepad2 className="w-5 h-5 text-zinc-950" />
            </div>
            <span className="text-xl font-black italic uppercase tracking-tighter text-white">LucrandoBet</span>
          </div>
          <p className="text-sm text-zinc-500 leading-relaxed">
            A LucrandoBet é a plataforma líder em entretenimento digital e apostas online. Oferecemos uma experiência segura, justa e emocionante para jogadores de todo o Brasil.
          </p>
          <div className="flex gap-4">
            {/* Social Icons Placeholder */}
            <div className="w-10 h-10 bg-zinc-900 rounded-xl border border-zinc-800 flex items-center justify-center hover:border-emerald-500/50 transition-colors cursor-pointer">
              <MessageCircle className="w-5 h-5 text-zinc-400" />
            </div>
            <div className="w-10 h-10 bg-zinc-900 rounded-xl border border-zinc-800 flex items-center justify-center hover:border-emerald-500/50 transition-colors cursor-pointer">
              <MonitorPlay className="w-5 h-5 text-zinc-400" />
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <h4 className="text-xs font-black uppercase tracking-widest text-zinc-100">Jogos</h4>
          <ul className="space-y-3 text-sm text-zinc-500">
            <li className="hover:text-emerald-500 cursor-pointer transition-colors">Crash (Aviator)</li>
            <li className="hover:text-emerald-500 cursor-pointer transition-colors">Double</li>
            <li className="hover:text-emerald-500 cursor-pointer transition-colors">Mines</li>
            <li className="hover:text-emerald-500 cursor-pointer transition-colors">Slots</li>
          </ul>
        </div>

        <div className="space-y-6">
          <h4 className="text-xs font-black uppercase tracking-widest text-zinc-100">Suporte</h4>
          <ul className="space-y-3 text-sm text-zinc-500">
            <li className="hover:text-emerald-500 cursor-pointer transition-colors">Central de Ajuda</li>
            <li className="hover:text-emerald-500 cursor-pointer transition-colors">Termos de Uso</li>
            <li className="hover:text-emerald-500 cursor-pointer transition-colors">Política de Privacidade</li>
            <li className="hover:text-emerald-500 cursor-pointer transition-colors">Jogo Responsável</li>
          </ul>
        </div>

        <div className="space-y-6">
          <h4 className="text-xs font-black uppercase tracking-widest text-zinc-100">Segurança</h4>
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-zinc-900 border border-zinc-800 p-4 rounded-2xl flex flex-col items-center gap-2 opacity-50 grayscale hover:grayscale-0 hover:opacity-100 transition-all cursor-pointer">
              <ShieldCheck className="w-6 h-6 text-emerald-500" />
              <span className="text-[8px] font-bold uppercase tracking-widest text-zinc-400">SSL Secure</span>
            </div>
            <div className="bg-zinc-900 border border-zinc-800 p-4 rounded-2xl flex flex-col items-center gap-2 opacity-50 grayscale hover:grayscale-0 hover:opacity-100 transition-all cursor-pointer">
              <Shield className="w-6 h-6 text-emerald-500" />
              <span className="text-[8px] font-bold uppercase tracking-widest text-zinc-400">Verified</span>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto border-t border-zinc-900 pt-8 flex flex-col md:flex-row items-center justify-between gap-6">
        <p className="text-[10px] font-bold text-zinc-600 uppercase tracking-widest">
          © 2026 LucrandoBet. Todos os direitos reservados. +18 Jogue com responsabilidade.
        </p>
        <div className="flex items-center gap-6 opacity-30">
          <img src="https://upload.wikimedia.org/wikipedia/commons/a/a2/Logo_Pix.png" alt="Pix" className="h-4 grayscale" />
          <img src="https://upload.wikimedia.org/wikipedia/commons/thumb/5/5e/Visa_Inc._logo.svg/2560px-Visa_Inc._logo.svg.png" alt="Visa" className="h-3 grayscale" />
          <img src="https://upload.wikimedia.org/wikipedia/commons/thumb/2/2a/Mastercard-logo.svg/1280px-Mastercard-logo.svg.png" alt="Mastercard" className="h-4 grayscale" />
        </div>
      </div>
    </footer>
  );
}

function PrizeCard({ level, prize, icon }: { level: number, prize: string, icon: React.ReactNode }) {
  return (
    <motion.div 
      whileHover={{ y: -5, scale: 1.02 }}
      className="bg-zinc-900 border border-zinc-800 p-6 rounded-3xl text-center space-y-3 hover:border-emerald-500/50 transition-all"
    >
      <motion.div 
        whileHover={{ rotate: 10, scale: 1.1 }}
        className="w-12 h-12 bg-zinc-800 rounded-2xl flex items-center justify-center mx-auto text-2xl"
      >
        {icon}
      </motion.div>
      <div>
        <p className="text-xs font-bold text-zinc-500 uppercase tracking-widest">Nível {level}</p>
        <p className="text-lg font-black italic uppercase text-zinc-100">{prize}</p>
      </div>
    </motion.div>
  );
}

function Skeleton({ className }: { className?: string }) {
  return (
    <div className={cn("animate-pulse bg-zinc-800/50 rounded-xl", className)} />
  );
}

function CrashGame({ profile, onUpdateBalance, showToast, checkLossLimit }: { profile: UserProfile | null, onUpdateBalance: (b: number) => void, showToast: (m: string, t?: 'success' | 'error') => void, checkLossLimit: (a: number) => boolean }) {
  const [gameState, setGameState] = useState<{
    phase: 'waiting' | 'running' | 'crashed';
    multiplier: number;
    timeLeft: number;
    crashPoint: number;
    cycleId: number;
  }>({ phase: 'waiting', multiplier: 1.0, timeLeft: 0, crashPoint: 0, cycleId: 0 });

  const [betAmount1, setBetAmount1] = useState('1.00');
  const [betAmount2, setBetAmount2] = useState('1.00');
  const [activeBet1, setActiveBet1] = useState<{ amount: number; cycleId: number; cashedOut: boolean; payout: number } | null>(null);
  const [activeBet2, setActiveBet2] = useState<{ amount: number; cycleId: number; cashedOut: boolean; payout: number } | null>(null);
  
  const [autoBet1, setAutoBet1] = useState(false);
  const [autoBet2, setAutoBet2] = useState(false);
  const [autoCashout1, setAutoCashout1] = useState(false);
  const [autoCashout2, setAutoCashout2] = useState(false);
  const [autoCashoutValue1, setAutoCashoutValue1] = useState('2.00');
  const [autoCashoutValue2, setAutoCashoutValue2] = useState('2.00');
  const [betPanelTab1, setBetPanelTab1] = useState<'bet' | 'auto'>('bet');
  const [betPanelTab2, setBetPanelTab2] = useState<'bet' | 'auto'>('bet');

  const [history, setHistory] = useState<number[]>([]);
  const [currentBets, setCurrentBets] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Synchronized Game Logic
  useEffect(() => {
    const updateGame = () => {
      const now = Date.now();
      const cycleDuration = 15000; // 15s total
      const waitingDuration = 5000; // 5s to bet
      
      const elapsed = now % cycleDuration;
      const cycleId = Math.floor(now / cycleDuration);
      
      // Deterministic crash point based on cycleId
      const seed = (cycleId * 15485863) % 2147483647;
      const random = (seed % 10000) / 10000;
      const crashPoint = Math.max(1.0, 1 / (1 - random * 0.98));
      
      // Growth: multiplier = 1.07 ^ t (where t is seconds)
      const runningDuration = (Math.log(crashPoint) / Math.log(1.07)) * 1000;
      
      if (elapsed < waitingDuration) {
        setGameState({ phase: 'waiting', multiplier: 1.0, timeLeft: Math.ceil((waitingDuration - elapsed) / 1000), crashPoint, cycleId });
      } else if (elapsed < waitingDuration + runningDuration) {
        const t = (elapsed - waitingDuration) / 1000;
        const currentMultiplier = Math.pow(1.07, t);
        setGameState({ phase: 'running', multiplier: currentMultiplier, timeLeft: 0, crashPoint, cycleId });
      } else {
        setGameState({ phase: 'crashed', multiplier: crashPoint, timeLeft: 0, crashPoint, cycleId });
      }
    };

    const interval = setInterval(updateGame, 50);
    const timer = setTimeout(() => setIsLoading(false), 1000);
    return () => {
      clearInterval(interval);
      clearTimeout(timer);
    };
  }, []);

  // Handle History and Auto-Loss
  const lastCycleId = useRef(0);
  useEffect(() => {
    if (gameState.phase === 'crashed' && gameState.cycleId !== lastCycleId.current) {
      setHistory(prev => [gameState.crashPoint, ...prev].slice(0, 15));
      lastCycleId.current = gameState.cycleId;
      
      // Check losses
      [activeBet1, activeBet2].forEach((bet, idx) => {
        if (bet && bet.cycleId === gameState.cycleId && !bet.cashedOut) {
          showToast(`Aposta ${idx + 1}: O avião voou longe!`, "error");
          if (idx === 0) setActiveBet1(null);
          else setActiveBet2(null);
        }
      });
    }
  }, [gameState.phase, gameState.cycleId, activeBet1, activeBet2]);

  // Fake current bets for the bottom panel
  useEffect(() => {
    if (gameState.phase === 'waiting') {
      const names = ['a***r', 't***a', '3***6', 'b***r', 'c***r', 'f***d', 'g***h', 'm***n'];
      const newBets = names.map(name => ({
        id: Math.random(),
        playerName: name,
        betAmount: Math.floor(Math.random() * 500) + 10,
        multiplier: null,
        payout: null
      }));
      setCurrentBets(newBets);
    } else if (gameState.phase === 'running') {
      // Randomly cash out fake players
      setCurrentBets(prev => prev.map(bet => {
        if (!bet.multiplier && Math.random() < 0.05) {
          return {
            ...bet,
            multiplier: gameState.multiplier,
            payout: bet.betAmount * gameState.multiplier
          };
        }
        return bet;
      }));
    }
  }, [gameState.phase, gameState.multiplier]);

  // Canvas Animation
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrame: number;
    const draw = () => {
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      // Draw Radial Lines Background
      ctx.save();
      ctx.translate(0, h);
      const lines = 12;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.03)';
      ctx.lineWidth = 40;
      for (let i = 0; i < lines; i++) {
        const angle = (i / lines) * (Math.PI / 2);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(angle) * w * 2, -Math.sin(angle) * h * 2);
        ctx.stroke();
      }
      ctx.restore();

      if (gameState.phase === 'running' || gameState.phase === 'crashed') {
        const progress = Math.min(1, (gameState.multiplier - 1) / (gameState.crashPoint - 1 || 1));
        const x = progress * (w * 0.8) + (w * 0.05);
        const y = h - (progress * (h * 0.7) + (h * 0.1));

        // Draw Path
        ctx.beginPath();
        ctx.moveTo(w * 0.05, h * 0.9);
        ctx.quadraticCurveTo(w * 0.3, h * 0.9, x, y);
        ctx.strokeStyle = '#d91d2a';
        ctx.lineWidth = 5;
        ctx.stroke();

        // Draw Gradient Area
        ctx.lineTo(x, h * 0.9);
        ctx.lineTo(w * 0.05, h * 0.9);
        const grad = ctx.createLinearGradient(0, y, 0, h * 0.9);
        grad.addColorStop(0, 'rgba(217, 29, 42, 0.3)');
        grad.addColorStop(1, 'rgba(217, 29, 42, 0)');
        ctx.fillStyle = grad;
        ctx.fill();

        // Draw Plane
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(-Math.PI / 8 * progress);
        
        // Simple Aviator Plane Shape
        ctx.fillStyle = '#d91d2a';
        ctx.beginPath();
        ctx.moveTo(-25, 0);
        ctx.lineTo(15, 0);
        ctx.lineTo(25, 5);
        ctx.lineTo(15, 10);
        ctx.lineTo(-25, 10);
        ctx.closePath();
        ctx.fill();
        
        // Wing
        ctx.beginPath();
        ctx.moveTo(-5, 0);
        ctx.lineTo(5, -15);
        ctx.lineTo(15, 0);
        ctx.fill();
        
        ctx.restore();
      }

      animationFrame = requestAnimationFrame(draw);
    };

    draw();
    return () => cancelAnimationFrame(animationFrame);
  }, [gameState.multiplier, gameState.phase]);

  const placeBet = async (panelIdx: number) => {
    if (!profile) return;
    
    // If we are in waiting, we bet for the current cycle.
    // If we are in running/crashed, we bet for the next cycle.
    const targetCycleId = gameState.phase === 'waiting' ? gameState.cycleId : gameState.cycleId + 1;
    
    // Check if we already have a bet for this cycle
    const currentBet = panelIdx === 1 ? activeBet1 : activeBet2;
    if (currentBet && currentBet.cycleId === targetCycleId) {
      // If it's for the next round, we can cancel it
      if (gameState.phase !== 'waiting') {
        onUpdateBalance(profile.balance + currentBet.amount);
        if (panelIdx === 1) setActiveBet1(null);
        else setActiveBet2(null);
        showToast(`Aposta ${panelIdx} cancelada`, "success");
      }
      return;
    }

    if (gameState.phase === 'running' && !currentBet) {
      // Allow betting for next round during running
    } else if (gameState.phase !== 'waiting' && gameState.phase !== 'crashed') {
      // return; // We can actually bet for next round anytime
    }

    const amount = parseFloat(panelIdx === 1 ? betAmount1 : betAmount2);
    if (amount <= 0 || amount > profile.balance) return showToast("Saldo insuficiente", "error");
    if (!checkLossLimit(amount)) return;

    onUpdateBalance(profile.balance - amount);
    const bet = { amount, cycleId: targetCycleId, cashedOut: false, payout: 0 };
    if (panelIdx === 1) setActiveBet1(bet);
    else setActiveBet2(bet);
    showToast(`Aposta ${panelIdx} aceita!`, "success");
  };

  const cashOut = async (panelIdx: number) => {
    if (!profile || gameState.phase !== 'running') return;
    const activeBet = panelIdx === 1 ? activeBet1 : activeBet2;
    if (!activeBet || activeBet.cashedOut || activeBet.cycleId !== gameState.cycleId) return;
    
    const winAmount = activeBet.amount * gameState.multiplier;
    onUpdateBalance(profile.balance + winAmount);
    const updatedBet = { ...activeBet, cashedOut: true, payout: winAmount };
    if (panelIdx === 1) setActiveBet1(updatedBet);
    else setActiveBet2(updatedBet);
    showToast(`Você sacou R$ ${winAmount.toFixed(2)}!`, "success");
    
    try {
      await addDoc(collection(db, 'game_sessions'), {
        userId: profile.uid,
        playerName: profile.displayName,
        gameType: 'crash',
        betAmount: activeBet.amount,
        payout: winAmount,
        multiplier: gameState.multiplier,
        outcome: 'win',
        createdAt: serverTimestamp()
      });
    } catch (e) {
      console.error(e);
    }
  };

  // Auto Bet Logic
  useEffect(() => {
    if (gameState.phase === 'waiting') {
      if (autoBet1 && (!activeBet1 || activeBet1.cycleId !== gameState.cycleId)) {
        placeBet(1);
      }
      if (autoBet2 && (!activeBet2 || activeBet2.cycleId !== gameState.cycleId)) {
        placeBet(2);
      }
    }
  }, [gameState.phase, gameState.cycleId, autoBet1, autoBet2, activeBet1, activeBet2]);

  // Auto Cashout Logic
  useEffect(() => {
    if (gameState.phase === 'running') {
      if (autoCashout1 && activeBet1 && !activeBet1.cashedOut && activeBet1.cycleId === gameState.cycleId) {
        if (gameState.multiplier >= parseFloat(autoCashoutValue1)) {
          cashOut(1);
        }
      }
      if (autoCashout2 && activeBet2 && !activeBet2.cashedOut && activeBet2.cycleId === gameState.cycleId) {
        if (gameState.multiplier >= parseFloat(autoCashoutValue2)) {
          cashOut(2);
        }
      }
    }
  }, [gameState.multiplier, gameState.phase, autoCashout1, autoCashout2, activeBet1, activeBet2, autoCashoutValue1, autoCashoutValue2]);

  if (isLoading) return <div className="p-8 text-center text-zinc-500">Carregando Aviator...</div>;

  return (
    <div className="max-w-4xl mx-auto flex flex-col gap-4">
      {/* Top History Bar */}
      <div className="bg-[#141516] p-2 rounded-t-xl flex items-center gap-2 overflow-x-auto no-scrollbar border-b border-white/5">
        {history.map((h, i) => (
          <div 
            key={i}
            className={cn(
              "px-2 py-0.5 rounded-full text-[10px] font-bold min-w-[45px] text-center",
              h < 2 ? "text-blue-400" : h < 10 ? "text-purple-400" : "text-pink-400"
            )}
          >
            {h.toFixed(2)}x
          </div>
        ))}
        {history.length === 0 && <span className="text-[10px] text-zinc-600">HISTÓRICO</span>}
      </div>

      {/* Main Game Area */}
      <div className="bg-[#1b1c1d] rounded-xl relative overflow-hidden aspect-video flex flex-col border border-white/5">
        <div className="absolute top-4 left-4 z-20 flex items-center gap-2">
          <span className="text-[#d91d2a] font-black italic text-xl tracking-tighter">Aviator</span>
        </div>
        
        <div className="flex-1 relative flex items-center justify-center">
          <canvas ref={canvasRef} width={800} height={450} className="absolute inset-0 w-full h-full" />
          
          <div className="relative z-10 text-center">
            <AnimatePresence mode="wait">
              {gameState.phase === 'running' ? (
                <motion.div 
                  key="multiplier"
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className="text-6xl md:text-8xl font-black text-white"
                >
                  {gameState.multiplier.toFixed(2)}x
                </motion.div>
              ) : gameState.phase === 'crashed' ? (
                <motion.div key="crashed" className="space-y-1">
                  <p className="text-[#d91d2a] text-xl font-black uppercase italic">FLEW AWAY!</p>
                  <p className="text-5xl md:text-7xl font-black text-zinc-500">{gameState.multiplier.toFixed(2)}x</p>
                </motion.div>
              ) : (
                <div className="flex flex-col items-center gap-4">
                  <div className="w-16 h-16 border-4 border-[#d91d2a] border-t-transparent rounded-full animate-spin" />
                  <p className="text-zinc-500 font-bold uppercase tracking-widest text-sm">Aguardando próxima rodada...</p>
                </div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>

      {/* Betting Panels */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {[1, 2].map(idx => {
          const amount = idx === 1 ? betAmount1 : betAmount2;
          const setAmount = idx === 1 ? setBetAmount1 : setBetAmount2;
          const activeBet = idx === 1 ? activeBet1 : activeBet2;
          const isNextRound = activeBet && activeBet.cycleId > gameState.cycleId;
          const isCurrentRound = activeBet && activeBet.cycleId === gameState.cycleId && !activeBet.cashedOut;
          
          const tab = idx === 1 ? betPanelTab1 : betPanelTab2;
          const setTab = idx === 1 ? setBetPanelTab1 : setBetPanelTab2;
          const autoBet = idx === 1 ? autoBet1 : autoBet2;
          const setAutoBet = idx === 1 ? setAutoBet1 : setAutoBet2;
          const autoCashout = idx === 1 ? autoCashout1 : autoCashout2;
          const setAutoCashout = idx === 1 ? setAutoCashout1 : setAutoCashout2;
          const autoCashoutVal = idx === 1 ? autoCashoutValue1 : autoCashoutValue2;
          const setAutoCashoutVal = idx === 1 ? setAutoCashoutValue1 : setAutoCashoutValue2;

          return (
            <div key={idx} className="bg-[#242526] p-4 rounded-2xl border border-white/5 flex flex-col gap-3">
              <div className="flex justify-center gap-4 mb-1">
                <button 
                  onClick={() => setTab('bet')}
                  className={cn("text-[10px] font-bold uppercase pb-1 transition-colors", tab === 'bet' ? "text-zinc-100 border-b-2 border-[#d91d2a]" : "text-zinc-500")}
                >
                  Aposta
                </button>
                <button 
                  onClick={() => setTab('auto')}
                  className={cn("text-[10px] font-bold uppercase pb-1 transition-colors", tab === 'auto' ? "text-zinc-100 border-b-2 border-[#d91d2a]" : "text-zinc-500")}
                >
                  Auto
                </button>
              </div>

              <div className="flex gap-3 items-center">
                <div className="flex-1 flex flex-col gap-2">
                  <div className="bg-[#141516] rounded-xl p-2 flex flex-col gap-1 border border-white/5">
                    <div className="flex items-center justify-between">
                      <button onClick={() => setAmount(Math.max(1, parseFloat(amount) - 1).toFixed(2))} className="w-6 h-6 rounded-full bg-zinc-800 flex items-center justify-center text-zinc-400">-</button>
                      <input 
                        type="number" 
                        value={amount} 
                        onChange={e => setAmount(e.target.value)}
                        className="bg-transparent text-center font-bold text-lg w-20 focus:outline-none"
                      />
                      <button onClick={() => setAmount((parseFloat(amount) + 1).toFixed(2))} className="w-6 h-6 rounded-full bg-zinc-800 flex items-center justify-center text-zinc-400">+</button>
                    </div>
                    <div className="grid grid-cols-2 gap-1">
                      {['10', '20', '50', '100'].map(v => (
                        <button key={v} onClick={() => setAmount(v + '.00')} className="text-[9px] font-bold bg-zinc-800 py-1 rounded-md text-zinc-400 hover:text-white">{v}</button>
                      ))}
                    </div>
                  </div>

                  {tab === 'auto' && (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between bg-[#141516] p-2 rounded-xl border border-white/5">
                        <span className="text-[9px] font-bold text-zinc-500 uppercase">Auto Aposta</span>
                        <button 
                          onClick={() => setAutoBet(!autoBet)}
                          className={cn("w-8 h-4 rounded-full relative transition-colors", autoBet ? "bg-[#28a745]" : "bg-zinc-800")}
                        >
                          <div className={cn("absolute top-0.5 w-3 h-3 bg-white rounded-full transition-all", autoBet ? "left-4.5" : "left-0.5")} />
                        </button>
                      </div>
                      <div className="flex items-center gap-2 bg-[#141516] p-2 rounded-xl border border-white/5">
                        <button 
                          onClick={() => setAutoCashout(!autoCashout)}
                          className={cn("w-8 h-4 rounded-full relative transition-colors shrink-0", autoCashout ? "bg-[#28a745]" : "bg-zinc-800")}
                        >
                          <div className={cn("absolute top-0.5 w-3 h-3 bg-white rounded-full transition-all", autoCashout ? "left-4.5" : "left-0.5")} />
                        </button>
                        <span className="text-[9px] font-bold text-zinc-500 uppercase shrink-0">Auto Saque</span>
                        <input 
                          type="number" 
                          value={autoCashoutVal}
                          onChange={e => setAutoCashoutVal(e.target.value)}
                          className="bg-zinc-900 border border-white/10 rounded px-2 py-0.5 text-[10px] font-bold text-center w-full focus:outline-none"
                        />
                      </div>
                    </div>
                  )}
                </div>

                {gameState.phase === 'waiting' || isNextRound ? (
                  <button 
                    onClick={() => placeBet(idx)}
                    className={cn(
                      "flex-1 h-full min-h-[80px] rounded-xl font-black uppercase text-sm flex flex-col items-center justify-center gap-1 shadow-lg transition-all",
                      isNextRound ? "bg-[#d91d2a] text-white hover:bg-[#b51823]" : "bg-[#28a745] text-white hover:bg-[#218838]"
                    )}
                  >
                    <span>{isNextRound ? "CANCELAR" : "APOSTA"}</span>
                    <span className="text-xs">{parseFloat(amount).toFixed(2)} BRL</span>
                  </button>
                ) : isCurrentRound && gameState.phase === 'running' ? (
                  <button 
                    onClick={() => cashOut(idx)}
                    className="flex-1 h-full min-h-[80px] bg-[#ff9900] text-zinc-950 rounded-xl font-black uppercase text-sm flex flex-col items-center justify-center gap-1 shadow-lg hover:bg-[#e68a00]"
                  >
                    <span>SACAR</span>
                    <span className="text-xs">{(activeBet.amount * gameState.multiplier).toFixed(2)} BRL</span>
                  </button>
                ) : (
                  <button 
                    onClick={() => placeBet(idx)}
                    className="flex-1 h-full min-h-[80px] bg-[#28a745] text-white rounded-xl font-black uppercase text-sm flex flex-col items-center justify-center gap-1 shadow-lg hover:bg-[#218838]"
                  >
                    <span>APOSTA</span>
                    <span className="text-[10px] opacity-70">PRÓX. RODADA</span>
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Bottom Tabs & List */}
      <div className="bg-[#141516] rounded-xl overflow-hidden border border-white/5">
        <div className="flex border-b border-white/5">
          {['Apostas', 'Anterior', 'Topo'].map(t => (
            <button key={t} className={cn("flex-1 py-3 text-[10px] font-bold uppercase tracking-widest", t === 'Apostas' ? "text-white bg-zinc-800/50" : "text-zinc-500")}>
              {t}
            </button>
          ))}
        </div>
        <div className="p-2 space-y-1 max-h-[300px] overflow-y-auto no-scrollbar">
          <div className="flex justify-between text-[8px] font-bold text-zinc-600 uppercase px-2 mb-2">
            <span>Jogador</span>
            <div className="flex gap-8">
              <span>Aposta BRL</span>
              <span>X</span>
              <span>Prêmio BRL</span>
            </div>
          </div>
          {currentBets.map(bet => (
            <div key={bet.id} className={cn("flex justify-between items-center px-2 py-1.5 rounded-md text-[10px] font-bold", bet.multiplier ? "bg-green-500/10" : "bg-transparent")}>
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 rounded-full bg-zinc-800 flex items-center justify-center text-[8px]">👤</div>
                <span className="text-zinc-400">{bet.playerName}</span>
              </div>
              <div className="flex gap-8 items-center">
                <span className="text-zinc-300 w-12 text-right">{bet.betAmount.toFixed(2)}</span>
                <span className={cn("w-10 text-right", bet.multiplier ? "text-blue-400" : "text-zinc-700")}>{bet.multiplier ? bet.multiplier.toFixed(2) + 'x' : '-'}</span>
                <span className={cn("w-16 text-right", bet.payout ? "text-white" : "text-zinc-700")}>{bet.payout ? bet.payout.toFixed(2) : '-'}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function DoubleGame({ profile, onUpdateBalance, showToast, checkLossLimit }: { profile: UserProfile | null, onUpdateBalance: (b: number) => void, showToast: (m: string, t?: 'success' | 'error') => void, checkLossLimit: (a: number) => boolean }) {
  const [gameState, setGameState] = useState<{
    phase: 'waiting' | 'spinning' | 'result';
    timeLeft: number;
    result: 'red' | 'black' | 'white';
    cycleId: number;
  }>({ phase: 'waiting', timeLeft: 0, result: 'red', cycleId: 0 });

  const [betAmount, setBetAmount] = useState('1.00');
  const [activeBet, setActiveBet] = useState<{ amount: number; color: 'red' | 'black' | 'white'; cycleId: number } | null>(null);
  const [history, setHistory] = useState<('red' | 'black' | 'white')[]>([]);
  const [currentBets, setCurrentBets] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Synchronized Game Logic
  useEffect(() => {
    const updateGame = () => {
      const now = Date.now();
      const cycleDuration = 20000; // 20s total
      const waitingDuration = 10000; // 10s to bet
      const spinningDuration = 5000; // 5s spin
      const resultDuration = 5000; // 5s result
      
      const elapsed = now % cycleDuration;
      const cycleId = Math.floor(now / cycleDuration);
      
      // Deterministic result based on cycleId
      const seed = (cycleId * 15485863) % 2147483647;
      const random = (seed % 100) / 100;
      let result: 'red' | 'black' | 'white';
      if (random < 0.07) result = 'white';
      else if (random < 0.535) result = 'red';
      else result = 'black';
      
      if (elapsed < waitingDuration) {
        setGameState({ phase: 'waiting', timeLeft: Math.ceil((waitingDuration - elapsed) / 1000), result: null, cycleId });
      } else if (elapsed < waitingDuration + spinningDuration) {
        setGameState({ phase: 'spinning', timeLeft: 0, result, cycleId });
      } else {
        setGameState({ phase: 'result', timeLeft: 0, result, cycleId });
      }
    };

    const interval = setInterval(updateGame, 100);
    const timer = setTimeout(() => setIsLoading(false), 1000);
    return () => {
      clearInterval(interval);
      clearTimeout(timer);
    };
  }, []);

  // Handle History and Payouts
  const lastCycleId = useRef(0);
  useEffect(() => {
    if (gameState.phase === 'result' && gameState.cycleId !== lastCycleId.current) {
      setHistory(prev => [gameState.result!, ...prev].slice(0, 20));
      lastCycleId.current = gameState.cycleId;
      
      if (activeBet && activeBet.cycleId === gameState.cycleId) {
        if (activeBet.color === gameState.result) {
          const multiplier = activeBet.color === 'white' ? 14 : 2;
          const winAmount = activeBet.amount * multiplier;
          onUpdateBalance(profile!.balance + winAmount);
          showToast(`Você ganhou R$ ${winAmount.toFixed(2)}!`, "success");
          
          addDoc(collection(db, 'game_sessions'), {
            userId: profile!.uid,
            playerName: profile!.displayName,
            gameType: 'double',
            betAmount: activeBet.amount,
            payout: winAmount,
            multiplier,
            outcome: 'win',
            createdAt: serverTimestamp()
          }).catch(console.error);
        } else {
          showToast("Não foi desta vez!", "error");
        }
        setActiveBet(null);
      }
    }
  }, [gameState.phase, gameState.cycleId, activeBet]);

  // Fake current bets for the bottom panel
  useEffect(() => {
    if (gameState.phase === 'waiting') {
      const names = ['j***o', 'm***a', 'k***i', 'p***o', 'l***u', 'r***o', 'v***i', 'x***y'];
      const newBets = names.map(name => ({
        id: Math.random(),
        playerName: name,
        betAmount: Math.floor(Math.random() * 200) + 5,
        color: ['red', 'black', 'white'][Math.floor(Math.random() * 3)],
        payout: null
      }));
      setCurrentBets(newBets);
    } else if (gameState.phase === 'result') {
      setCurrentBets(prev => prev.map(bet => {
        if (bet.color === gameState.result) {
          const mult = bet.color === 'white' ? 14 : 2;
          return { ...bet, payout: bet.betAmount * mult };
        }
        return bet;
      }));
    }
  }, [gameState.phase, gameState.result]);

  const placeBet = async (color: 'red' | 'black' | 'white') => {
    if (!profile || gameState.phase !== 'waiting' || activeBet) return;
    const amount = parseFloat(betAmount);
    if (amount <= 0 || amount > profile.balance) return showToast("Saldo insuficiente", "error");
    if (!checkLossLimit(amount)) return;

    onUpdateBalance(profile.balance - amount);
    setActiveBet({ amount, color, cycleId: gameState.cycleId });
    showToast(`Aposta no ${color === 'red' ? 'Vermelho' : color === 'black' ? 'Preto' : 'Branco'} aceita!`, "success");
  };

  if (isLoading) return <div className="p-8 text-center text-zinc-500">Carregando Double...</div>;

  return (
    <div className="max-w-4xl mx-auto flex flex-col gap-4">
      {/* Top History Bar */}
      <div className="bg-[#141516] p-2 rounded-t-xl flex items-center gap-2 overflow-x-auto no-scrollbar border-b border-white/5">
        {history.map((h, i) => (
          <div 
            key={i}
            className={cn(
              "w-6 h-6 rounded-full border border-white/10 flex-shrink-0",
              h === 'red' ? "bg-red-500" : h === 'black' ? "bg-zinc-800" : "bg-white"
            )}
          />
        ))}
        {history.length === 0 && <span className="text-[10px] text-zinc-600">HISTÓRICO</span>}
      </div>

      {/* Main Game Area - Slider Style */}
      <div className="bg-[#1b1c1d] rounded-xl relative overflow-hidden h-48 flex flex-col items-center justify-center border border-white/5">
        {/* Pointer */}
        <div className="absolute top-0 bottom-0 left-1/2 -translate-x-1/2 w-1 bg-white z-20 shadow-[0_0_15px_rgba(255,255,255,0.5)]" />
        
        {/* Slider */}
        <div className="w-full overflow-hidden relative h-32">
          <motion.div 
            animate={gameState.phase === 'spinning' ? { x: -2000 } : gameState.phase === 'result' ? { x: -1000 } : { x: 0 }}
            transition={gameState.phase === 'spinning' ? { duration: 5, ease: [0.45, 0.05, 0.55, 0.95] } : { duration: 0 }}
            className="flex absolute top-0 left-0 h-full"
          >
            {[...Array(100)].map((_, i) => {
              const colors = ['red', 'black', 'red', 'black', 'red', 'black', 'white', 'black', 'red', 'black', 'red', 'black', 'red', 'black'];
              const color = colors[i % colors.length];
              return (
                <div 
                  key={i} 
                  className={cn(
                    "w-20 h-full flex-shrink-0 border-r border-zinc-900 flex items-center justify-center text-xl font-black",
                    color === 'red' ? "bg-red-500 text-white" : color === 'black' ? "bg-zinc-800 text-white" : "bg-white text-zinc-950"
                  )}
                >
                  {i % 15}
                </div>
              );
            })}
          </motion.div>
        </div>

        {/* Timer/Status */}
        <div className="absolute bottom-4 text-center">
          {gameState.phase === 'waiting' ? (
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
              <span className="text-[10px] font-black uppercase tracking-widest text-zinc-400">Giro em {gameState.timeLeft}s</span>
            </div>
          ) : (
            <span className="text-[10px] font-black uppercase tracking-widest text-zinc-500">Sorteando...</span>
          )}
        </div>
      </div>

      {/* Betting Controls */}
      <div className="bg-[#242526] p-6 rounded-2xl border border-white/5 space-y-6">
        <div className="flex flex-col md:flex-row gap-4 items-center">
          <div className="flex-1 w-full">
            <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest ml-1">Quantia</label>
            <div className="relative mt-1">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 font-bold text-zinc-500">R$</span>
              <input 
                type="number" 
                value={betAmount}
                onChange={e => setBetAmount(e.target.value)}
                className="w-full bg-[#141516] border border-white/5 rounded-xl p-4 pl-12 focus:outline-none focus:border-white/20 transition-colors font-mono font-bold"
              />
            </div>
          </div>
          <div className="grid grid-cols-4 gap-2 w-full md:w-auto">
            {['10', '20', '50', '100'].map(v => (
              <button key={v} onClick={() => setBetAmount(v + '.00')} className="bg-zinc-800 hover:bg-zinc-700 text-[10px] font-bold py-3 px-4 rounded-xl transition-colors">{v}</button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <button 
            onClick={() => placeBet('red')}
            disabled={gameState.phase !== 'waiting' || !!activeBet}
            className={cn(
              "h-16 rounded-xl font-black uppercase text-sm flex flex-col items-center justify-center gap-1 transition-all shadow-lg",
              activeBet?.color === 'red' ? "bg-red-500 text-white" : "bg-red-500/20 text-red-500 border border-red-500/30 hover:bg-red-500/30"
            )}
          >
            <span>VERMELHO</span>
            <span className="text-[10px]">2x</span>
          </button>
          <button 
            onClick={() => placeBet('white')}
            disabled={gameState.phase !== 'waiting' || !!activeBet}
            className={cn(
              "h-16 rounded-xl font-black uppercase text-sm flex flex-col items-center justify-center gap-1 transition-all shadow-lg",
              activeBet?.color === 'white' ? "bg-white text-zinc-950" : "bg-white/10 text-white border border-white/20 hover:bg-white/20"
            )}
          >
            <span>BRANCO</span>
            <span className="text-[10px]">14x</span>
          </button>
          <button 
            onClick={() => placeBet('black')}
            disabled={gameState.phase !== 'waiting' || !!activeBet}
            className={cn(
              "h-16 rounded-xl font-black uppercase text-sm flex flex-col items-center justify-center gap-1 transition-all shadow-lg",
              activeBet?.color === 'black' ? "bg-zinc-800 text-white" : "bg-zinc-800/20 text-zinc-400 border border-zinc-800/30 hover:bg-zinc-800/30"
            )}
          >
            <span>PRETO</span>
            <span className="text-[10px]">2x</span>
          </button>
        </div>
      </div>

      {/* Bottom List */}
      <div className="bg-[#141516] rounded-xl overflow-hidden border border-white/5">
        <div className="flex border-b border-white/5">
          <button className="flex-1 py-3 text-[10px] font-bold uppercase tracking-widest text-white bg-zinc-800/50">Apostas</button>
          <button className="flex-1 py-3 text-[10px] font-bold uppercase tracking-widest text-zinc-500">Histórico</button>
        </div>
        <div className="p-2 space-y-1 max-h-[300px] overflow-y-auto no-scrollbar">
          <div className="flex justify-between text-[8px] font-bold text-zinc-600 uppercase px-2 mb-2">
            <span>Jogador</span>
            <div className="flex gap-8">
              <span>Aposta BRL</span>
              <span>Cor</span>
              <span>Prêmio BRL</span>
            </div>
          </div>
          {currentBets.map(bet => (
            <div key={bet.id} className={cn("flex justify-between items-center px-2 py-1.5 rounded-md text-[10px] font-bold", bet.payout ? "bg-green-500/10" : "bg-transparent")}>
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 rounded-full bg-zinc-800 flex items-center justify-center text-[8px]">👤</div>
                <span className="text-zinc-400">{bet.playerName}</span>
              </div>
              <div className="flex gap-8 items-center">
                <span className="text-zinc-300 w-12 text-right">{bet.betAmount.toFixed(2)}</span>
                <div className={cn("w-10 flex justify-end")}>
                  <div className={cn("w-3 h-3 rounded-full", bet.color === 'red' ? "bg-red-500" : bet.color === 'black' ? "bg-zinc-800" : "bg-white")} />
                </div>
                <span className={cn("w-16 text-right", bet.payout ? "text-white" : "text-zinc-700")}>{bet.payout ? bet.payout.toFixed(2) : '-'}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function MinesGame({ profile, onUpdateBalance, showToast, checkLossLimit }: { profile: UserProfile | null, onUpdateBalance: (b: number) => void, showToast: (m: string, t?: 'success' | 'error') => void, checkLossLimit: (a: number) => boolean }) {
  const [betAmount, setBetAmount] = useState('1.00');
  const [minesCount, setMinesCount] = useState(3);
  const [grid, setGrid] = useState<{ isMine: boolean, isRevealed: boolean }[]>([]);
  const [gameState, setGameState] = useState<'idle' | 'playing' | 'ended'>('idle');
  const [revealedCount, setRevealedCount] = useState(0);
  const [currentMultiplier, setCurrentMultiplier] = useState(1);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => setIsLoading(false), 1000);
    return () => clearTimeout(timer);
  }, []);

  const calculateMultiplier = (revealed: number, mines: number) => {
    const totalCells = 25;
    let multiplier = 1;
    for (let i = 0; i < revealed; i++) {
      multiplier *= (totalCells - i) / (totalCells - i - mines);
    }
    return multiplier * 0.97; // 3% house edge
  };

  const startGame = () => {
    if (!profile) return;
    const amount = parseFloat(betAmount);
    if (amount <= 0 || amount > profile.balance) return showToast("Saldo insuficiente", "error");
    if (!checkLossLimit(amount)) return;

    onUpdateBalance(profile.balance - amount);

    const newGrid = Array(25).fill(null).map(() => ({ isMine: false, isRevealed: false }));
    let minesPlaced = 0;
    while (minesPlaced < minesCount) {
      const idx = Math.floor(Math.random() * 25);
      if (!newGrid[idx].isMine) {
        newGrid[idx].isMine = true;
        minesPlaced++;
      }
    }

    setGrid(newGrid);
    setGameState('playing');
    setRevealedCount(0);
    setCurrentMultiplier(1);
    showToast("Jogo iniciado! Escolha uma célula.", "success");
  };

  const revealCell = (idx: number) => {
    if (gameState !== 'playing' || grid[idx].isRevealed) return;

    const newGrid = [...grid];
    newGrid[idx].isRevealed = true;
    setGrid(newGrid);

    if (newGrid[idx].isMine) {
      setGameState('ended');
      showToast("BOOM! Você perdeu.", "error");
      // Reveal all mines
      setGrid(prev => prev.map(cell => cell.isMine ? { ...cell, isRevealed: true } : cell));
    } else {
      const nextRevealed = revealedCount + 1;
      setRevealedCount(nextRevealed);
      const nextMult = calculateMultiplier(nextRevealed, minesCount);
      setCurrentMultiplier(nextMult);
    }
  };

  const cashOut = async () => {
    if (gameState !== 'playing' || revealedCount === 0) return;

    const amount = parseFloat(betAmount);
    const winAmount = amount * currentMultiplier;
    onUpdateBalance(profile!.balance + winAmount);
    setGameState('ended');
    showToast(`Parabéns! Você sacou R$ ${winAmount.toFixed(2)}`, "success");

    // Log session
    try {
      await addDoc(collection(db, 'game_sessions'), {
        userId: profile!.uid,
        playerName: profile!.displayName,
        gameType: 'mines',
        betAmount: amount,
        payout: winAmount,
        multiplier: currentMultiplier,
        outcome: 'win',
        createdAt: serverTimestamp()
      });
    } catch (e) {
      console.error("Error logging mines session", e);
    }

    // Reveal all
    setGrid(prev => prev.map(cell => ({ ...cell, isRevealed: true })));
  };

  const [currentBets, setCurrentBets] = useState<any[]>([]);

  // Fake current bets for the bottom panel
  useEffect(() => {
    if (gameState === 'idle') {
      const names = ['m***s', 'g***e', 'r***a', 'p***l', 't***o', 'v***r', 'k***n', 'z***e'];
      const newBets = names.map(name => ({
        id: Math.random(),
        playerName: name,
        betAmount: Math.floor(Math.random() * 300) + 5,
        mines: Math.floor(Math.random() * 5) + 1,
        multiplier: null,
        payout: null
      }));
      setCurrentBets(newBets);
    } else if (gameState === 'ended') {
      // Randomly cash out fake players
      setCurrentBets(prev => prev.map(bet => {
        if (!bet.multiplier && Math.random() < 0.3) {
          const mult = 1.5 + Math.random() * 5;
          return {
            ...bet,
            multiplier: mult,
            payout: bet.betAmount * mult
          };
        }
        return bet;
      }));
    }
  }, [gameState]);

  if (isLoading) return <div className="p-8 text-center text-zinc-500">Carregando Mines...</div>;

  return (
    <div className="max-w-4xl mx-auto flex flex-col gap-8">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-1 bg-zinc-900 border border-white/5 p-8 rounded-[2.5rem] space-y-6">
          <div className="flex items-center gap-2 mb-4">
            <Target className="text-[#00ff00] w-6 h-6" />
            <h3 className="text-xl font-bold uppercase tracking-tighter">Mines</h3>
          </div>

          <div className="space-y-4">
            <div>
              <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest ml-1">Quantia</label>
              <div className="relative mt-1">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 font-bold text-zinc-500">R$</span>
                <input 
                  type="number" 
                  value={betAmount}
                  onChange={e => setBetAmount(e.target.value)}
                  disabled={gameState === 'playing'}
                  className="w-full bg-zinc-950 border border-white/5 rounded-2xl p-4 pl-12 focus:outline-none focus:border-[#00ff00] transition-colors font-mono font-bold"
                />
              </div>
            </div>

            <div>
              <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest ml-1">Minas: {minesCount}</label>
              <input 
                type="range" 
                min="1" 
                max="24" 
                value={minesCount}
                onChange={e => setMinesCount(parseInt(e.target.value))}
                disabled={gameState === 'playing'}
                className="w-full accent-[#00ff00] mt-2"
              />
            </div>

            {gameState === 'playing' ? (
              <button 
                onClick={cashOut}
                className="w-full bg-[#00ff00] text-black font-black py-5 rounded-2xl shadow-xl shadow-[#00ff00]/20 uppercase tracking-widest hover:scale-105 transition-transform"
              >
                Sacar R$ {(parseFloat(betAmount) * currentMultiplier).toFixed(2)}
              </button>
            ) : (
              <button 
                onClick={startGame}
                className="w-full bg-[#00ff00] text-black font-black py-5 rounded-2xl shadow-xl shadow-[#00ff00]/20 uppercase tracking-widest hover:scale-105 transition-transform"
              >
                Começar Jogo
              </button>
            )}

            {gameState === 'playing' && (
              <div className="bg-zinc-950 border border-white/5 p-4 rounded-2xl text-center">
                <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">Multiplicador Atual</p>
                <p className="text-2xl font-black text-[#00ff00]">{currentMultiplier.toFixed(2)}x</p>
              </div>
            )}
          </div>
        </div>

        <div className="lg:col-span-2 bg-zinc-950 border border-white/5 rounded-[2.5rem] p-8 flex items-center justify-center">
          <div className="grid grid-cols-5 gap-3 w-full max-w-md aspect-square">
            {(gameState === 'idle' ? Array(25).fill(null) : grid).map((cell, i) => (
              <motion.button
                key={i}
                whileHover={gameState === 'playing' && !cell?.isRevealed ? { scale: 1.05, backgroundColor: 'rgba(255,255,255,0.1)' } : {}}
                whileTap={gameState === 'playing' && !cell?.isRevealed ? { scale: 0.95 } : {}}
                onClick={() => revealCell(i)}
                disabled={gameState !== 'playing' || cell?.isRevealed}
                className={cn(
                  "aspect-square rounded-xl border transition-all flex items-center justify-center text-2xl",
                  !cell?.isRevealed ? "bg-zinc-900 border-white/5" : 
                  cell.isMine ? "bg-red-500/20 border-red-500 text-red-500 shadow-[0_0_15px_rgba(239,68,68,0.3)]" : 
                  "bg-[#00ff00]/20 border-[#00ff00] text-[#00ff00] shadow-[0_0_15px_rgba(0,255,0,0.3)]"
                )}
              >
                {cell?.isRevealed && (cell.isMine ? '💣' : '💎')}
              </motion.button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function BetOption({ label, odds, onClick }: { label: string, odds: number, onClick?: () => void }) {
  return (
    <motion.button 
      whileHover={{ scale: 1.05 }}
      whileTap={{ scale: 0.95 }}
      onClick={onClick}
      className="bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 p-2 rounded-xl min-w-[60px] transition-colors group"
    >
      <p className="text-[8px] font-bold text-zinc-500 uppercase group-hover:text-zinc-400">{label}</p>
      <p className="text-sm font-mono font-bold text-emerald-500">{odds.toFixed(2)}</p>
    </motion.button>
  );
}

function FeaturedMatch({ match, onBet }: { match: any, onBet: (m: any, s: string) => void }) {
  return (
    <motion.div whileHover={{ scale: 1.01 }} className="bg-zinc-900 border border-zinc-800 p-6 rounded-3xl flex flex-col md:flex-row items-center justify-between gap-6 hover:border-emerald-500/30 transition-all">
      <div className="flex items-center gap-6 w-full md:w-auto">
        <div className="bg-zinc-800 p-3 rounded-2xl text-center min-w-[80px]">
          <p className="text-[10px] font-bold text-zinc-500 uppercase">Início</p>
          <p className="text-lg font-mono font-bold text-emerald-500">{match.time}</p>
        </div>
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="bg-emerald-500/10 text-emerald-500 text-[10px] font-bold px-2 py-0.5 rounded uppercase">{match.league}</span>
            <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse" />
            <span className="text-[10px] font-bold text-emerald-500 uppercase">Destaque</span>
          </div>
          <h4 className="text-xl font-bold">{match.title}</h4>
          <p className="text-zinc-400 text-sm">{match.desc}</p>
        </div>
      </div>
      <div className="flex items-center gap-6 w-full md:w-auto justify-between md:justify-end">
        <div className="flex gap-2">
          <BetOption label="Casa" odds={match.odds} onClick={() => onBet(match, 'Casa')} />
          <BetOption label="X" odds={3.40} onClick={() => onBet(match, 'Empate')} />
          <BetOption label="Fora" odds={2.80} onClick={() => onBet(match, 'Fora')} />
        </div>
        <motion.button 
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => onBet(match, 'Casa')}
          className="bg-emerald-500 text-zinc-950 font-bold px-8 py-3 rounded-xl hover:bg-emerald-400 transition-colors shadow-lg shadow-emerald-500/20"
        >
          Apostar
        </motion.button>
      </div>
    </motion.div>
  );
}

function AdminPanel({ onBack, events, showToast }: { onBack: () => void, events: BetEvent[], showToast: (m: string, t?: 'success' | 'error') => void }) {
  const [title, setTitle] = useState('');
  const [desc, setDesc] = useState('');
  const [odds, setOdds] = useState('1.5');

  const createEvent = async () => {
    if (!title || !desc) return;
    try {
      await addDoc(collection(db, 'events'), {
        title,
        description: desc,
        odds: parseFloat(odds),
        status: 'open',
        createdAt: serverTimestamp()
      });
      showToast("Evento criado com sucesso!");
      setTitle('');
      setDesc('');
    } catch (e) {
      handleFirestoreError(e, OperationType.CREATE, 'events');
    }
  };

  const deleteEvent = async (id: string) => {
    try {
      await updateDoc(doc(db, 'events', id), { status: 'closed' });
      showToast("Evento encerrado!");
    } catch (e) {
      handleFirestoreError(e, OperationType.UPDATE, `events/${id}`);
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      className="space-y-8"
    >
      <div className="flex items-center gap-4">
        <button onClick={onBack} className="p-2 hover:bg-zinc-900 rounded-full"><ChevronRight className="rotate-180" /></button>
        <h2 className="text-3xl font-bold">Painel Administrativo</h2>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-zinc-900 border border-zinc-800 p-8 rounded-3xl space-y-6">
          <h3 className="text-xl font-bold">Criar Novo Evento</h3>
          <div className="space-y-4">
            <div>
              <label className="text-xs font-bold text-zinc-500 uppercase">Título</label>
              <input 
                value={title}
                onChange={e => setTitle(e.target.value)}
                className="w-full bg-zinc-800 border border-zinc-700 rounded-xl p-3 mt-1" 
                placeholder="Ex: Flamengo vs Palmeiras" 
              />
            </div>
            <div>
              <label className="text-xs font-bold text-zinc-500 uppercase">Descrição</label>
              <textarea 
                value={desc}
                onChange={e => setDesc(e.target.value)}
                className="w-full bg-zinc-800 border border-zinc-700 rounded-xl p-3 mt-1 h-24" 
                placeholder="Detalhes do jogo..." 
              />
            </div>
            <div>
              <label className="text-xs font-bold text-zinc-500 uppercase">Odds</label>
              <input 
                type="number"
                step="0.1"
                value={odds}
                onChange={e => setOdds(e.target.value)}
                className="w-full bg-zinc-800 border border-zinc-700 rounded-xl p-3 mt-1" 
              />
            </div>
            <motion.button 
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={createEvent}
              className="w-full bg-emerald-500 text-zinc-950 font-bold py-4 rounded-xl hover:bg-emerald-400 transition-all"
            >
              Publicar Evento
            </motion.button>
          </div>
        </div>

        <div className="bg-zinc-900 border border-zinc-800 p-8 rounded-3xl space-y-6">
          <h3 className="text-xl font-bold">Eventos Recentes</h3>
          <div className="space-y-4 max-h-[500px] overflow-y-auto pr-2 custom-scrollbar">
            {events.map((event, i) => (
              <motion.div 
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.05 }}
                key={event.id} 
                className="bg-zinc-800 p-4 rounded-2xl flex items-center justify-between gap-4"
              >
                <div>
                  <h4 className="font-bold text-sm">{event.title}</h4>
                  <p className="text-[10px] text-zinc-500">{event.status === 'open' ? 'Aberto' : 'Encerrado'}</p>
                </div>
                <motion.button 
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                  onClick={() => deleteEvent(event.id)}
                  disabled={event.status === 'closed'}
                  className="p-2 text-red-500 hover:bg-red-500/10 rounded-lg disabled:opacity-30"
                >
                  <AlertCircle className="w-4 h-4" />
                </motion.button>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </motion.div>
  );
}

function ProfilePanel({ profile, user, showToast, setVerificationStep, setShowDepositModal, deposits, withdrawals }: { profile: UserProfile | null, user: FirebaseUser | null, showToast: (m: string, t?: 'success' | 'error') => void, setVerificationStep: (step: number) => void, setShowDepositModal: (show: boolean) => void, deposits: any[], withdrawals: any[] }) {
  const [displayName, setDisplayName] = useState(profile?.displayName || '');
  const [isSaving, setIsSaving] = useState(false);
  const [chartData, setChartData] = useState<any[]>([]);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  // Build chart data
  useEffect(() => {
    if (!profile) return;
    
    // Combine and sort by date
    const allTransactions = [
      ...deposits.map(d => ({ date: d.createdAt?.toDate() || new Date(), amount: d.amount, type: 'deposit' })),
      ...withdrawals.map(w => ({ date: w.createdAt?.toDate() || new Date(), amount: -w.amount, type: 'withdrawal' }))
    ].sort((a, b) => a.date.getTime() - b.date.getTime());

    let currentBalance = 100; // Initial bonus
    const data = allTransactions.map(t => {
      currentBalance += t.amount;
      return {
        time: t.date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        balance: currentBalance
      };
    });

    // Add current balance as last point
    data.push({
      time: 'Agora',
      balance: profile.balance
    });

    setChartData(data);
  }, [deposits, withdrawals, profile?.balance]);

  const handleSetFixedBalance = async () => {
    if (!user) return;
    try {
      const privateRef = doc(db, 'users', user.uid, 'private', 'data');
      await updateDoc(privateRef, {
        balance: 100
      });
      showToast("Saldo definido para R$ 100,00 com sucesso!", "success");
    } catch (e) {
      handleFirestoreError(e, OperationType.UPDATE, `users/${user.uid}/private/data`);
      showToast("Erro ao definir saldo", "error");
    }
  };

  const handleSaveName = async () => {
    if (!profile) return;
    if (!displayName.trim()) return showToast("O nome não pode estar vazio", "error");
    setIsSaving(true);
    try {
      await updateDoc(doc(db, 'users', profile.uid), {
        displayName: displayName.trim()
      });
      showToast("Nome atualizado com sucesso!");
    } catch (e) {
      handleFirestoreError(e, OperationType.UPDATE, `users/${profile.uid}`);
      showToast("Erro ao atualizar nome", "error");
    } finally {
      setIsSaving(false);
    }
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !profile) return;
    
    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = async () => {
        const canvas = document.createElement('canvas');
        const MAX_WIDTH = 200;
        const MAX_HEIGHT = 200;
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > MAX_WIDTH) {
            height *= MAX_WIDTH / width;
            width = MAX_WIDTH;
          }
        } else {
          if (height > MAX_HEIGHT) {
            width *= MAX_HEIGHT / height;
            height = MAX_HEIGHT;
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx?.drawImage(img, 0, 0, width, height);
        
        const dataUrl = canvas.toDataURL('image/jpeg', 0.7);
        
        try {
          await updateDoc(doc(db, 'users', profile.uid), {
            photoURL: dataUrl
          });
          showToast("Foto atualizada com sucesso!");
        } catch (error) {
          console.error(error);
          showToast("Erro ao atualizar foto. A imagem pode ser muito grande.", "error");
        }
      };
      img.src = event.target?.result as string;
    };
    reader.readAsDataURL(file);
  };

  return (
    <motion.div 
      variants={tabVariants}
      initial="hidden"
      animate="visible"
      exit="exit"
      className="max-w-4xl mx-auto space-y-8"
    >
      <motion.div variants={itemVariants} className="bg-zinc-900 border border-zinc-800 p-8 rounded-[2.5rem] space-y-8">
        <div className="flex items-center gap-4">
          <User className="text-emerald-500 w-8 h-8" />
          <h2 className="text-3xl font-black italic uppercase tracking-tighter">Meu Perfil</h2>
        </div>

        <div className="flex flex-col md:flex-row gap-8 items-start">
          <div className="flex flex-col items-center gap-4">
            <div className="relative group">
              <div className="w-32 h-32 rounded-full bg-zinc-800 border-4 border-zinc-700 overflow-hidden flex items-center justify-center">
                {profile?.photoURL ? (
                  <img src={profile.photoURL} alt="Profile" className="w-full h-full object-cover" />
                ) : (
                  <User className="w-12 h-12 text-zinc-500" />
                )}
              </div>
              <button 
                onClick={() => fileInputRef.current?.click()}
                className="absolute bottom-0 right-0 bg-emerald-500 text-zinc-950 p-3 rounded-full hover:bg-emerald-400 transition-colors shadow-lg"
              >
                <Camera className="w-5 h-5" />
              </button>
              <input 
                type="file" 
                ref={fileInputRef} 
                onChange={handlePhotoUpload} 
                accept="image/*" 
                capture="user"
                className="hidden" 
              />
            </div>
            
            <div className="text-center space-y-3">
              <div className={cn(
                "inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-widest",
                profile?.isVerified ? "bg-emerald-500/10 text-emerald-500" : "bg-amber-500/10 text-amber-500"
              )}>
                {profile?.isVerified ? <CheckCircle2 className="w-3 h-3" /> : <AlertCircle className="w-3 h-3" />}
                {profile?.isVerified ? "Verificado" : "Não Verificado"}
              </div>
              {!profile?.isVerified && (
                <button 
                  onClick={() => setVerificationStep(1)}
                  className="block w-full text-[10px] font-bold text-amber-500 hover:text-amber-400 uppercase tracking-widest underline underline-offset-4"
                >
                  Verificar Conta
                </button>
              )}
            </div>
          </div>

          <div className="flex-1 space-y-6 w-full">
            <div>
              <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest ml-1">Nome de Exibição</label>
              <div className="flex gap-2 mt-1">
                <input 
                  type="text" 
                  value={displayName}
                  onChange={e => setDisplayName(e.target.value)}
                  className="flex-1 bg-zinc-800 border border-zinc-700 rounded-2xl p-4 focus:outline-none focus:border-emerald-500 transition-colors font-bold"
                />
                <button 
                  onClick={handleSaveName}
                  disabled={isSaving || displayName === profile?.displayName}
                  className="bg-emerald-500 text-zinc-950 font-bold px-6 rounded-2xl hover:bg-emerald-400 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isSaving ? "Salvando..." : "Salvar"}
                </button>
              </div>
            </div>

            <div>
              <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest ml-1">Email</label>
              <input 
                type="email" 
                value={profile?.email || ''}
                disabled
                className="w-full bg-zinc-800/50 border border-zinc-800 rounded-2xl p-4 text-zinc-500 font-bold mt-1 cursor-not-allowed"
              />
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div className="bg-zinc-800/50 border border-zinc-800 p-4 rounded-2xl">
                <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-1">Nível</p>
                <p className="text-2xl font-black text-emerald-500">{profile?.level || 1}</p>
              </div>
              <div className="bg-zinc-800/50 border border-zinc-800 p-4 rounded-2xl">
                <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-1">Pontos</p>
                <p className="text-2xl font-black text-emerald-500">{profile?.points || 0}</p>
              </div>
              <div className="bg-zinc-800/50 border border-zinc-800 p-4 rounded-2xl">
                <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-1">Saldo</p>
                <p className="text-2xl font-black text-emerald-500">R$ {profile?.balance.toFixed(2)}</p>
              </div>
            </div>

            <button 
              onClick={() => setShowDepositModal(true)}
              className="w-full bg-emerald-500 text-zinc-950 font-bold py-4 rounded-2xl hover:bg-emerald-400 transition-all shadow-lg shadow-emerald-500/20 flex items-center justify-center gap-2 uppercase tracking-widest"
            >
              <Plus className="w-5 h-5" />
              Depositar Fundos
            </button>

            <button 
              onClick={handleSetFixedBalance}
              className="w-full bg-zinc-800 text-zinc-400 font-bold py-4 rounded-2xl hover:bg-zinc-700 transition-all border border-zinc-700 flex items-center justify-center gap-2 uppercase tracking-widest text-xs"
            >
              <Wallet className="w-4 h-4" />
              Resetar Saldo (R$ 100,00)
            </button>

            {/* Balance Chart */}
            <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-3xl space-y-4">
              <div className="flex items-center gap-2">
                <TrendingUp className="text-emerald-500 w-5 h-5" />
                <h3 className="font-bold uppercase tracking-widest text-sm">Evolução do Saldo</h3>
              </div>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#27272a" vertical={false} />
                    <XAxis 
                      dataKey="time" 
                      stroke="#71717a" 
                      fontSize={10} 
                      tickLine={false} 
                      axisLine={false} 
                    />
                    <YAxis 
                      stroke="#71717a" 
                      fontSize={10} 
                      tickLine={false} 
                      axisLine={false} 
                      tickFormatter={(val) => `R$${val}`}
                    />
                    <Tooltip 
                      contentStyle={{ backgroundColor: '#18181b', border: '1px solid #27272a', borderRadius: '12px' }}
                      itemStyle={{ color: '#10b981', fontWeight: 'bold' }}
                      labelStyle={{ color: '#71717a', marginBottom: '4px' }}
                    />
                    <Line 
                      type="monotone" 
                      dataKey="balance" 
                      stroke="#10b981" 
                      strokeWidth={3} 
                      dot={{ fill: '#10b981', strokeWidth: 2, r: 4 }}
                      activeDot={{ r: 6, strokeWidth: 0 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Responsible Gaming Section */}
            <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-3xl space-y-6">
              <div className="flex items-center gap-2">
                <ShieldAlert className="text-emerald-500 w-5 h-5" />
                <h3 className="font-bold uppercase tracking-widest text-sm">Jogo Responsável</h3>
              </div>
              
              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest ml-1">Limite de Depósito Diário</label>
                    <div className="relative">
                      <span className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-500 font-bold">R$</span>
                      <input 
                        type="number"
                        value={profile?.depositLimitDaily || ''}
                        onChange={async (e) => {
                          if (!user) return;
                          const val = e.target.value ? parseFloat(e.target.value) : null;
                          try {
                            await updateDoc(doc(db, 'users', user.uid, 'private', 'data'), { depositLimitDaily: val });
                          } catch (err) {
                            handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}/private/data`);
                          }
                        }}
                        placeholder="Sem limite"
                        className="w-full bg-zinc-800 border border-zinc-700 rounded-xl p-3 pl-10 focus:outline-none focus:border-emerald-500 transition-colors font-bold"
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest ml-1">Limite de Perda Diária</label>
                    <div className="relative">
                      <span className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-500 font-bold">R$</span>
                      <input 
                        type="number"
                        value={profile?.lossLimitDaily || ''}
                        onChange={async (e) => {
                          if (!user) return;
                          const val = e.target.value ? parseFloat(e.target.value) : null;
                          try {
                            await updateDoc(doc(db, 'users', user.uid, 'private', 'data'), { lossLimitDaily: val });
                          } catch (err) {
                            handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}/private/data`);
                          }
                        }}
                        placeholder="Sem limite"
                        className="w-full bg-zinc-800 border border-zinc-700 rounded-xl p-3 pl-10 focus:outline-none focus:border-emerald-500 transition-colors font-bold"
                      />
                    </div>
                  </div>
                </div>

                <div className="space-y-3">
                  <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest ml-1">Autoexclusão Temporária</label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {[
                      { label: '24 Horas', hours: 24 },
                      { label: '7 Dias', hours: 168 },
                      { label: '30 Dias', hours: 720 },
                      { label: '90 Dias', hours: 2160 }
                    ].map((period) => (
                      <button
                        key={period.label}
                        onClick={async () => {
                          if (!user) return;
                          const until = new Date();
                          until.setHours(until.getHours() + period.hours);
                          if (confirm(`Tem certeza que deseja se autoexcluir por ${period.label}? Você não poderá acessar sua conta até ${until.toLocaleString()}.`)) {
                            try {
                              await updateDoc(doc(db, 'users', user.uid, 'private', 'data'), { 
                                selfExclusionUntil: until.toISOString() 
                              });
                              showToast(`Autoexclusão ativada até ${until.toLocaleString()}`);
                              window.location.reload();
                            } catch (err) {
                              handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}/private/data`);
                            }
                          }
                        }}
                        className="bg-zinc-800 border border-zinc-700 hover:border-red-500/50 hover:text-red-500 py-3 rounded-xl text-[10px] font-bold uppercase tracking-widest transition-all"
                      >
                        {period.label}
                      </button>
                    ))}
                  </div>
                  <p className="text-[10px] text-zinc-500 italic">Ao ativar a autoexclusão, você será desconectado e não poderá entrar na conta pelo período selecionado.</p>
                </div>
              </div>
            </div>

            {/* Deposit History */}
            <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-3xl space-y-4">
              <div className="flex items-center gap-2">
                <History className="text-emerald-500 w-5 h-5" />
                <h3 className="font-bold uppercase tracking-widest text-sm">Histórico de Depósitos</h3>
              </div>
              <div className="space-y-3">
                {deposits.length === 0 ? (
                  <p className="text-zinc-500 text-xs text-center py-4">Nenhum depósito realizado ainda.</p>
                ) : (
                  deposits.slice().reverse().map((deposit) => (
                    <div key={deposit.id} className="flex items-center justify-between p-4 bg-zinc-800/50 rounded-2xl border border-zinc-800">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-emerald-500/10 rounded-xl flex items-center justify-center">
                          <Plus className="text-emerald-500 w-5 h-5" />
                        </div>
                        <div>
                          <p className="font-bold text-sm">R$ {deposit.amount.toFixed(2)}</p>
                          <p className="text-[10px] text-zinc-500 uppercase tracking-widest">{deposit.method}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-[10px] text-zinc-400 font-mono">
                          {deposit.createdAt?.toDate().toLocaleDateString()}
                        </p>
                        <p className="text-[10px] text-emerald-500 font-bold uppercase tracking-widest">Concluído</p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Withdrawal History */}
            <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-3xl space-y-4">
              <div className="flex items-center gap-2">
                <ArrowDownToLine className="text-emerald-500 w-5 h-5" />
                <h3 className="font-bold uppercase tracking-widest text-sm">Histórico de Saques</h3>
              </div>
              <div className="space-y-3">
                {withdrawals.length === 0 ? (
                  <p className="text-zinc-500 text-xs text-center py-4">Nenhum saque realizado ainda.</p>
                ) : (
                  withdrawals.slice().reverse().map((withdrawal) => (
                    <div key={withdrawal.id} className="flex items-center justify-between p-4 bg-zinc-800/50 rounded-2xl border border-zinc-800">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-amber-500/10 rounded-xl flex items-center justify-center">
                          <ArrowDownToLine className="text-amber-500 w-5 h-5" />
                        </div>
                        <div>
                          <p className="font-bold text-sm">R$ {withdrawal.amount.toFixed(2)}</p>
                          <p className="text-[10px] text-zinc-500 uppercase tracking-widest truncate max-w-[120px]">PIX: {withdrawal.pixKey}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-[10px] text-zinc-400 font-mono">
                          {withdrawal.createdAt?.toDate().toLocaleDateString()}
                        </p>
                        <p className={cn(
                          "text-[10px] font-bold uppercase tracking-widest",
                          withdrawal.status === 'approved' ? "text-emerald-500" :
                          withdrawal.status === 'rejected' ? "text-red-500" :
                          "text-amber-500"
                        )}>
                          {withdrawal.status === 'approved' ? 'Aprovado' :
                           withdrawal.status === 'rejected' ? 'Rejeitado' : 'Pendente'}
                        </p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {profile && <TwoFactorSetup profile={profile} showToast={showToast} />}
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}

function TwoFactorPrompt({ secret, onSuccess, onCancel }: { secret: string, onSuccess: () => void, onCancel: () => void }) {
  const [code, setCode] = useState('');
  const [error, setError] = useState('');

  const handleVerify = () => {
    const totp = new OTPAuth.TOTP({
      issuer: "LucrandoBet",
      label: "User",
      algorithm: "SHA1",
      digits: 6,
      period: 30,
      secret: OTPAuth.Secret.fromBase32(secret)
    });

    const delta = totp.validate({ token: code, window: 1 });
    if (delta !== null) {
      onSuccess();
    } else {
      setError('Código inválido. Tente novamente.');
      setCode('');
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      className="bg-zinc-900 border border-zinc-800 p-8 rounded-[2.5rem] space-y-6 max-w-sm w-full text-center"
    >
      <div className="w-16 h-16 bg-emerald-500/10 rounded-full flex items-center justify-center mx-auto">
        <Shield className="w-8 h-8 text-emerald-500" />
      </div>
      <h2 className="text-2xl font-black uppercase tracking-tighter">Autenticação 2FA</h2>
      <p className="text-zinc-400 text-sm">Digite o código de 6 dígitos gerado pelo seu aplicativo autenticador.</p>
      
      <div className="space-y-4">
        <input 
          type="text" 
          maxLength={6}
          value={code}
          onChange={e => setCode(e.target.value.replace(/\D/g, ''))}
          placeholder="000000"
          className="w-full bg-zinc-950 border border-zinc-800 rounded-2xl p-4 text-center text-2xl font-mono tracking-[0.5em] focus:outline-none focus:border-emerald-500 transition-colors"
        />
        {error && <p className="text-red-500 text-xs font-bold">{error}</p>}
        
        <button 
          onClick={handleVerify}
          disabled={code.length !== 6}
          className="w-full bg-emerald-500 text-zinc-950 font-black py-4 rounded-xl hover:bg-emerald-400 transition-colors disabled:opacity-50"
        >
          Verificar
        </button>
        <button 
          onClick={onCancel}
          className="w-full text-zinc-500 text-xs font-bold hover:text-zinc-300 transition-colors uppercase tracking-widest"
        >
          Cancelar e Sair
        </button>
      </div>
    </motion.div>
  );
}

function TwoFactorSetup({ profile, showToast }: { profile: UserProfile, showToast: (m: string, t?: 'success' | 'error') => void }) {
  const [isSettingUp, setIsSettingUp] = useState(false);
  const [secret, setSecret] = useState('');
  const [uri, setUri] = useState('');
  const [code, setCode] = useState('');
  const [error, setError] = useState('');

  const handleStartSetup = () => {
    const newSecret = new OTPAuth.Secret({ size: 20 });
    const totp = new OTPAuth.TOTP({
      issuer: "LucrandoBet",
      label: profile.email,
      algorithm: "SHA1",
      digits: 6,
      period: 30,
      secret: newSecret
    });
    
    setSecret(newSecret.base32);
    setUri(totp.toString());
    setIsSettingUp(true);
  };

  const handleVerifyAndEnable = async () => {
    const totp = new OTPAuth.TOTP({
      issuer: "LucrandoBet",
      label: profile.email,
      algorithm: "SHA1",
      digits: 6,
      period: 30,
      secret: OTPAuth.Secret.fromBase32(secret)
    });

    const delta = totp.validate({ token: code, window: 1 });
    if (delta !== null) {
      try {
        await updateDoc(doc(db, 'users', profile.uid, 'private', 'data'), {
          twoFactorEnabled: true,
          twoFactorSecret: secret
        });
        showToast("Autenticação 2FA ativada com sucesso!");
        setIsSettingUp(false);
        setCode('');
      } catch (e) {
        handleFirestoreError(e, OperationType.UPDATE, `users/${profile.uid}/private/data`);
        showToast("Erro ao ativar 2FA", "error");
      }
    } else {
      setError('Código inválido. Tente novamente.');
    }
  };

  const handleDisable = async () => {
    try {
      await updateDoc(doc(db, 'users', profile.uid, 'private', 'data'), {
        twoFactorEnabled: false,
        twoFactorSecret: null
      });
      showToast("Autenticação 2FA desativada com sucesso!");
    } catch (e) {
      handleFirestoreError(e, OperationType.UPDATE, `users/${profile.uid}/private/data`);
      showToast("Erro ao desativar 2FA", "error");
    }
  };

  if (profile.twoFactorEnabled) {
    return (
      <div className="bg-zinc-800/50 border border-zinc-800 p-6 rounded-2xl space-y-4">
        <div className="flex items-center gap-3 text-emerald-500">
          <Shield className="w-6 h-6" />
          <h3 className="font-bold uppercase tracking-widest">Autenticação 2FA Ativada</h3>
        </div>
        <p className="text-zinc-400 text-sm">Sua conta está protegida com autenticação de dois fatores.</p>
        <button 
          onClick={handleDisable}
          className="bg-red-500/10 text-red-500 font-bold px-6 py-3 rounded-xl hover:bg-red-500/20 transition-colors text-sm uppercase tracking-widest"
        >
          Desativar 2FA
        </button>
      </div>
    );
  }

  if (isSettingUp) {
    return (
      <div className="bg-zinc-800/50 border border-zinc-800 p-6 rounded-2xl space-y-6">
        <div className="flex items-center gap-3 text-emerald-500">
          <Shield className="w-6 h-6" />
          <h3 className="font-bold uppercase tracking-widest">Configurar 2FA</h3>
        </div>
        
        <div className="flex flex-col md:flex-row gap-8 items-center">
          <div className="bg-white p-4 rounded-xl">
            <QRCodeSVG value={uri} size={150} />
          </div>
          <div className="space-y-4 flex-1">
            <p className="text-zinc-400 text-sm">1. Escaneie o QR Code com seu aplicativo autenticador (Google Authenticator, Authy, etc).</p>
            <p className="text-zinc-400 text-sm">2. Digite o código de 6 dígitos gerado pelo aplicativo para confirmar.</p>
            
            <div className="space-y-2">
              <input 
                type="text" 
                maxLength={6}
                value={code}
                onChange={e => setCode(e.target.value.replace(/\D/g, ''))}
                placeholder="000000"
                className="w-full bg-zinc-900 border border-zinc-700 rounded-xl p-3 text-center text-xl font-mono tracking-[0.5em] focus:outline-none focus:border-emerald-500 transition-colors"
              />
              {error && <p className="text-red-500 text-xs font-bold">{error}</p>}
            </div>
            
            <div className="flex gap-2">
              <button 
                onClick={handleVerifyAndEnable}
                disabled={code.length !== 6}
                className="flex-1 bg-emerald-500 text-zinc-950 font-bold py-3 rounded-xl hover:bg-emerald-400 transition-colors disabled:opacity-50"
              >
                Ativar
              </button>
              <button 
                onClick={() => setIsSettingUp(false)}
                className="px-6 text-zinc-500 font-bold hover:text-zinc-300 transition-colors"
              >
                Cancelar
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-zinc-800/50 border border-zinc-800 p-6 rounded-2xl space-y-4">
      <div className="flex items-center gap-3 text-zinc-400">
        <Shield className="w-6 h-6" />
        <h3 className="font-bold uppercase tracking-widest">Autenticação 2FA</h3>
      </div>
      <p className="text-zinc-400 text-sm">Aumente a segurança da sua conta exigindo um código adicional ao fazer login.</p>
      <button 
        onClick={handleStartSetup}
        className="bg-emerald-500 text-zinc-950 font-bold px-6 py-3 rounded-xl hover:bg-emerald-400 transition-colors text-sm uppercase tracking-widest"
      >
        Configurar 2FA
      </button>
    </div>
  );
}

function SlotsSection({ showToast }: { showToast: (m: string, t?: 'success' | 'error') => void }) {
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => setIsLoading(false), 1500);
    return () => clearTimeout(timer);
  }, []);

  const slots = [
    {
      id: 'gates-of-olympus',
      title: 'Gates of Olympus',
      provider: 'Pragmatic Play',
      image: 'https://picsum.photos/seed/zeus/600/400?blur=1',
      description: 'Entre no reino de Zeus e multiplique seus ganhos até 5000x.'
    },
    {
      id: 'sweet-bonanza',
      title: 'Sweet Bonanza',
      provider: 'Pragmatic Play',
      image: 'https://picsum.photos/seed/candy/600/400?blur=1',
      description: 'Uma explosão de doces e multiplicadores suculentos esperam por você.'
    },
    {
      id: 'sugar-rush',
      title: 'Sugar Rush',
      provider: 'Pragmatic Play',
      image: 'https://picsum.photos/seed/sugar/600/400?blur=1',
      description: 'Guloseimas pegajosas e multiplicadores que dobram a cada queda.'
    },
    {
      id: 'big-bass-bonanza',
      title: 'Big Bass Bonanza',
      provider: 'Pragmatic Play',
      image: 'https://picsum.photos/seed/fishing/600/400?blur=1',
      description: 'Pesque os maiores prêmios nesta aventura aquática emocionante.'
    },
    {
      id: 'wolf-gold',
      title: 'Wolf Gold',
      provider: 'Pragmatic Play',
      image: 'https://picsum.photos/seed/wolf/600/400?blur=1',
      description: 'Uive para a lua e conquiste jackpots selvagens no deserto.'
    },
    {
      id: 'starburst',
      title: 'Starburst',
      provider: 'NetEnt',
      image: 'https://picsum.photos/seed/galaxy/600/400?blur=1',
      description: 'Uma jornada intergaláctica com joias brilhantes e ganhos estelares.'
    },
    {
      id: 'gonzos-quest',
      title: "Gonzo's Quest",
      provider: 'NetEnt',
      image: 'https://picsum.photos/seed/jungle/600/400?blur=1',
      description: 'Junte-se a Gonzo na busca pelo Eldorado nesta aventura épica.'
    },
    {
      id: 'book-of-dead',
      title: 'Book of Dead',
      provider: 'Play\'n GO',
      image: 'https://picsum.photos/seed/egypt/600/400?blur=1',
      description: 'Explore as pirâmides do Egito e descubra tesouros ancestrais.'
    },
    {
      id: 'the-dog-house',
      title: 'The Dog House',
      provider: 'Pragmatic Play',
      image: 'https://picsum.photos/seed/dog/600/400?blur=1',
      description: 'Uma vizinhança amigável cheia de multiplicadores e rodadas grátis.'
    },
    {
      id: 'starlight-princess',
      title: 'Starlight Princess',
      provider: 'Pragmatic Play',
      image: 'https://picsum.photos/seed/anime/600/400?blur=1',
      description: 'Suba aos céus com a princesa e multiplique seus ganhos com magia.'
    },
    {
      id: 'fruit-party',
      title: 'Fruit Party',
      provider: 'Pragmatic Play',
      image: 'https://picsum.photos/seed/fruit/600/400?blur=1',
      description: 'Uma festa de frutas coloridas com multiplicadores aleatórios massivos.'
    },
    {
      id: 'dead-or-alive-2',
      title: 'Dead or Alive 2',
      provider: 'NetEnt',
      image: 'https://picsum.photos/seed/western/600/400?blur=1',
      description: 'O Velho Oeste nunca foi tão lucrativo nesta sequência lendária.'
    }
  ];

  if (isLoading) {
    return (
      <div className="space-y-8">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Skeleton className="w-12 h-12 rounded-2xl" />
            <div className="space-y-2">
              <Skeleton className="w-48 h-8" />
              <Skeleton className="w-64 h-4" />
            </div>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[...Array(12)].map((_, i) => (
            <div key={i} className="bg-zinc-900 border border-zinc-800 rounded-[2rem] overflow-hidden p-6 space-y-4">
              <Skeleton className="aspect-video w-full rounded-2xl" />
              <div className="space-y-2">
                <Skeleton className="w-3/4 h-6" />
                <Skeleton className="w-full h-4" />
                <Skeleton className="w-full h-4" />
              </div>
              <Skeleton className="w-full h-14 rounded-2xl" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <motion.div 
      variants={tabVariants}
      initial="hidden"
      animate="visible"
      exit="exit"
      className="space-y-8"
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-[#00ff00]/10 rounded-2xl flex items-center justify-center">
            <LayoutGrid className="text-[#00ff00] w-6 h-6" />
          </div>
          <div>
            <h2 className="text-3xl font-black italic uppercase tracking-tighter">Slots Online</h2>
            <p className="text-zinc-500 text-sm font-bold uppercase tracking-widest">Os melhores provedores do mundo</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {slots.map((slot, index) => (
          <motion.div 
            key={slot.id}
            variants={itemVariants}
            custom={index}
            whileHover={{ 
              scale: 1.02, 
              y: -5,
              borderColor: 'rgba(0, 255, 0, 0.5)',
              boxShadow: '0 20px 25px -5px rgba(0, 255, 0, 0.1)'
            }}
            whileTap={{ scale: 0.98 }}
            className="group bg-zinc-900 border border-white/5 rounded-[2rem] overflow-hidden transition-all duration-300 cursor-pointer"
          >
            <div className="relative aspect-video overflow-hidden">
              <img 
                src={slot.image} 
                alt={slot.title}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black to-transparent opacity-60" />
              <div className="absolute bottom-4 left-6">
                <span className="text-[10px] font-bold text-[#00ff00] bg-[#00ff00]/10 px-2 py-1 rounded-full uppercase tracking-widest border border-[#00ff00]/20">
                  {slot.provider}
                </span>
              </div>
            </div>
            
            <div className="p-6 space-y-4">
              <div>
                <h3 className="text-xl font-bold italic uppercase tracking-tight group-hover:text-[#00ff00] transition-colors">{slot.title}</h3>
                <p className="text-zinc-500 text-sm line-clamp-2 mt-1">{slot.description}</p>
              </div>
              
              <motion.button 
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => showToast(`Iniciando ${slot.title}...`, "success")}
                className="w-full bg-zinc-800 text-white font-bold py-4 rounded-2xl hover:bg-[#00ff00] hover:text-black transition-all flex items-center justify-center gap-2 uppercase tracking-widest text-xs"
              >
                <Gamepad2 className="w-4 h-4" />
                Jogar Agora
              </motion.button>
            </div>
          </motion.div>
        ))}
      </div>
    </motion.div>
  );
}

function PlinkoGame({ profile, onUpdateBalance, showToast, checkLossLimit }: { profile: UserProfile | null, onUpdateBalance: (b: number) => void, showToast: (m: string, t?: 'success' | 'error') => void, checkLossLimit: (a: number) => boolean }) {
  const [betAmount, setBetAmount] = useState('1.00');
  const [rows, setRows] = useState(16);
  const [risk, setRisk] = useState<'low' | 'medium' | 'high'>('medium');
  const [balls, setBalls] = useState<any[]>([]);
  const [history, setHistory] = useState<number[]>([]);
  const [isDropping, setIsDropping] = useState(false);

  const multipliers: Record<string, Record<number, number[]>> = {
    low: {
      8: [5.6, 2.1, 1.1, 1, 0.5, 1, 1.1, 2.1, 5.6],
      12: [10, 3, 1.6, 1.4, 1.1, 1, 0.5, 1, 1.1, 1.4, 1.6, 3, 10],
      16: [16, 9, 2, 1.4, 1.4, 1.2, 1.1, 1, 0.5, 1, 1.1, 1.2, 1.4, 1.4, 2, 9, 16]
    },
    medium: {
      8: [13, 3, 1.3, 0.7, 0.4, 0.7, 1.3, 3, 13],
      12: [33, 11, 4, 2, 1.1, 0.6, 0.3, 0.6, 1.1, 2, 4, 11, 33],
      16: [110, 41, 10, 5, 3, 1.5, 1, 0.5, 0.3, 0.5, 1, 1.5, 3, 5, 10, 41, 110]
    },
    high: {
      8: [29, 4, 1.5, 0.3, 0.2, 0.3, 1.5, 4, 29],
      12: [170, 24, 8.1, 2, 0.7, 0.2, 0.2, 0.2, 0.7, 2, 8.1, 24, 170],
      16: [1000, 130, 26, 9, 4, 2, 0.2, 0.2, 0.2, 0.2, 0.2, 2, 4, 9, 26, 130, 1000]
    }
  };

  const dropBall = async () => {
    if (!profile) return showToast("Faça login para jogar", "error");
    const amount = parseFloat(betAmount);
    if (amount <= 0 || amount > profile.balance) return showToast("Saldo insuficiente", "error");
    if (!checkLossLimit(amount)) return;

    onUpdateBalance(profile.balance - amount);
    setIsDropping(true);

    const ballId = Date.now();
    const path: number[] = [];
    let currentPos = 0;
    for (let i = 0; i < rows; i++) {
      const direction = Math.random() < 0.5 ? -1 : 1;
      currentPos += direction;
      path.push(currentPos);
    }

    const finalIndex = (currentPos + rows) / 2;
    const multiplier = multipliers[risk][rows][finalIndex];
    const winAmount = amount * multiplier;

    const newBall = { id: ballId, path, multiplier, winAmount, amount };
    setBalls(prev => [...prev, newBall]);

    // Simulate ball animation delay
    setTimeout(async () => {
      setBalls(prev => prev.filter(b => b.id !== ballId));
      setHistory(prev => [multiplier, ...prev].slice(0, 10));
      onUpdateBalance(profile.balance + winAmount);
      
      if (multiplier >= 1) {
        showToast(`Você ganhou R$ ${winAmount.toFixed(2)}! (${multiplier}x)`, "success");
        try {
          await addDoc(collection(db, 'game_sessions'), {
            userId: profile.uid,
            playerName: profile.displayName,
            gameType: 'plinko',
            betAmount: amount,
            payout: winAmount,
            multiplier: multiplier,
            outcome: 'win',
            createdAt: serverTimestamp()
          });
        } catch (e) {
          console.error(e);
        }
      } else {
        showToast("Não foi desta vez!", "error");
      }
      setIsDropping(false);
    }, rows * 300);
  };

  return (
    <div className="max-w-4xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-8">
      {/* Controls */}
      <div className="bg-zinc-900 border border-white/5 p-6 rounded-[2.5rem] space-y-6 h-fit">
        <div className="space-y-2">
          <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest ml-1">Quantia</label>
          <div className="relative">
            <span className="absolute left-4 top-1/2 -translate-y-1/2 font-bold text-zinc-500">R$</span>
            <input 
              type="number" 
              value={betAmount}
              onChange={e => setBetAmount(e.target.value)}
              className="w-full bg-zinc-950 border border-white/5 rounded-2xl p-4 pl-12 focus:outline-none focus:border-emerald-500/50 transition-colors font-mono font-bold"
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button onClick={() => setBetAmount((parseFloat(betAmount) / 2).toFixed(2))} className="bg-zinc-800 hover:bg-zinc-700 py-2 rounded-xl text-[10px] font-bold uppercase">Metade</button>
            <button onClick={() => setBetAmount((parseFloat(betAmount) * 2).toFixed(2))} className="bg-zinc-800 hover:bg-zinc-700 py-2 rounded-xl text-[10px] font-bold uppercase">Dobro</button>
          </div>
        </div>

        <div className="space-y-2">
          <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest ml-1">Risco</label>
          <div className="grid grid-cols-3 gap-2">
            {(['low', 'medium', 'high'] as const).map(r => (
              <button 
                key={r}
                onClick={() => setRisk(r)}
                className={cn(
                  "py-2 rounded-xl text-[10px] font-bold uppercase transition-all",
                  risk === r ? "bg-emerald-500 text-zinc-950" : "bg-zinc-800 text-zinc-400 hover:bg-zinc-700"
                )}
              >
                {r === 'low' ? 'Baixo' : r === 'medium' ? 'Médio' : 'Alto'}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest ml-1">Linhas</label>
          <select 
            value={rows}
            onChange={e => setRows(parseInt(e.target.value))}
            className="w-full bg-zinc-950 border border-white/5 rounded-2xl p-4 focus:outline-none focus:border-emerald-500/50 transition-colors font-bold text-sm"
          >
            {[8, 12, 16].map(r => (
              <option key={r} value={r}>{r} Linhas</option>
            ))}
          </select>
        </div>

        <button 
          onClick={dropBall}
          disabled={isDropping}
          className="w-full bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 disabled:cursor-not-allowed text-zinc-950 font-black py-5 rounded-2xl transition-all shadow-xl shadow-emerald-500/20 uppercase tracking-widest text-sm"
        >
          Jogar
        </button>
      </div>

      {/* Board */}
      <div className="lg:col-span-2 bg-zinc-900 border border-white/5 p-8 rounded-[2.5rem] relative overflow-hidden flex flex-col items-center min-h-[600px]">
        <div className="flex-1 w-full flex flex-col items-center justify-center relative">
          {/* Pegs */}
          {[...Array(rows + 1)].map((_, row) => (
            <div key={row} className="flex gap-4 md:gap-8 mb-4 md:mb-8">
              {[...Array(row + 3)].map((_, col) => (
                <div key={col} className="w-1.5 h-1.5 md:w-2 md:h-2 bg-zinc-700 rounded-full shadow-[0_0_10px_rgba(255,255,255,0.1)]" />
              ))}
            </div>
          ))}

          {/* Multipliers */}
          <div className="flex gap-1 md:gap-2 mt-4 w-full justify-center">
            {multipliers[risk][rows].map((m, i) => (
              <div 
                key={i}
                className={cn(
                  "flex-1 max-w-[40px] py-2 rounded-lg text-[8px] md:text-[10px] font-black text-center transition-all transform hover:scale-110",
                  m >= 10 ? "bg-pink-500 text-white shadow-[0_0_15px_rgba(236,72,153,0.3)]" :
                  m >= 2 ? "bg-purple-500 text-white shadow-[0_0_15px_rgba(168,85,247,0.3)]" :
                  m >= 1 ? "bg-blue-500 text-white shadow-[0_0_15px_rgba(59,130,246,0.3)]" :
                  "bg-zinc-800 text-zinc-500"
                )}
              >
                {m}x
              </div>
            ))}
          </div>

          {/* Balls */}
          <AnimatePresence>
            {balls.map(ball => (
              <motion.div
                key={ball.id}
                initial={{ y: -50, x: 0 }}
                animate={{ 
                  y: rows * 40,
                  x: ball.path.reduce((acc: number, val: number) => acc + val * 10, 0)
                }}
                transition={{ duration: rows * 0.3, ease: "linear" }}
                className="absolute top-0 w-3 h-3 md:w-4 md:h-4 bg-emerald-500 rounded-full shadow-[0_0_15px_rgba(0,255,0,0.5)] z-30"
              />
            ))}
          </AnimatePresence>
        </div>

        {/* History */}
        <div className="absolute top-4 right-4 flex flex-col gap-2">
          {history.map((h, i) => (
            <motion.div 
              key={i}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              className={cn(
                "px-3 py-1 rounded-lg text-[10px] font-black text-center",
                h >= 2 ? "bg-emerald-500/20 text-emerald-500 border border-emerald-500/30" : "bg-zinc-800 text-zinc-500"
              )}
            >
              {h}x
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
}

function SupportButton({ showToast }: { showToast: (m: string, t?: 'success' | 'error') => void }) {
  return (
    <motion.button 
      whileHover={{ scale: 1.1 }}
      whileTap={{ scale: 0.9 }}
      onClick={() => showToast("Suporte via Chat em breve!", "success")}
      className="fixed bottom-6 right-6 w-16 h-16 bg-emerald-500 rounded-2xl flex items-center justify-center shadow-2xl shadow-emerald-500/20 z-50 group"
    >
      <MessageSquare className="w-8 h-8 text-zinc-950 group-hover:rotate-12 transition-transform" />
      <div className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 rounded-full border-2 border-zinc-950 animate-pulse" />
    </motion.button>
  );
}

