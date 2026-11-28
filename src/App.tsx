/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Mic, 
  MicOff, 
  Volume2, 
  VolumeX, 
  RotateCcw, 
  User, 
  Search, 
  PlusCircle, 
  ArrowUpRight, 
  ArrowDownLeft, 
  Check, 
  X, 
  HelpCircle, 
  Phone, 
  Store, 
  FileText, 
  AlertCircle,
  Keyboard,
  TrendingUp,
  Wallet,
  Users,
  Settings,
  Download,
  Share2,
  MessageCircle,
  QrCode,
  ShieldCheck,
  Globe,
  ArrowRight,
  Sparkles,
  ChevronDown,
  Lock,
  Zap,
  CheckCircle2,
  Moon,
  Sun,
  Menu,
  ChevronRight
} from 'lucide-react';

interface Customer {
  id: number;
  name: string;
  phone?: string;
  balance: number;
  last_activity?: string;
}

interface Entry {
  id: number;
  customer_id: number;
  amount: number;
  type: 'credit' | 'payment';
  transcript?: string;
  created_at: string;
}

interface CustomerDetails extends Customer {
  entries: Entry[];
}

interface ParseResult {
  intent: 'add_credit' | 'add_payment' | 'query_balance' | 'query_all' | 'unknown';
  customer: string | null;
  amount: number | null;
  confidence: number;
}

interface SettingsData {
  shop_name: string;
  owner_name: string;
  upi_id: string;
  phone: string;
  address: string;
}

export default function App() {
  const [view, setView] = useState<'landing' | 'app'>('landing');
  const [darkMode, setDarkMode] = useState(false);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [summary, setSummary] = useState({ total_credit: 0, total_payment: 0, total_pending: 0, total_customers: 0 });
  const [settings, setSettings] = useState<SettingsData>({ shop_name: 'Shri Ganesh Kirana', owner_name: 'Ramesh Gupta', upi_id: 'ganeshstore@okhdfcbank', phone: '9876543210', address: 'Main Market, Delhi' });
  
  // Voice & Parsing States
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [parseResult, setParseResult] = useState<ParseResult | null>(null);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState<CustomerDetails | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [customerFilter, setCustomerFilter] = useState<'all' | 'pending' | 'clear'>('all');
  const [manualInputOpen, setManualInputOpen] = useState(false);
  const [manualText, setManualText] = useState('');
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [statusMessage, setStatusMessage] = useState('Mic dabayein aur boliye (e.g. "Ramesh ko 500 udhaar")');
  const [lastActionText, setLastActionText] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'home' | 'customers' | 'settings'>('home');
  const [lang, setLang] = useState<'hi' | 'en'>('hi');
  const [faqOpen, setFaqOpen] = useState<number | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    // Check initial route or hash
    if (window.location.pathname === '/app' || window.location.hash === '#app') {
      setView('app');
    }
    fetchData();
    fetchSettings();
    setupSpeechRecognition();
  }, []);

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [darkMode]);

  const navigateTo = (newView: 'landing' | 'app') => {
    setView(newView);
    window.history.pushState({}, '', newView === 'app' ? '/app' : '/');
    window.scrollTo(0, 0);
  };

  const fetchData = async () => {
    try {
      const [custRes, sumRes] = await Promise.all([
        fetch('/api/customers'),
        fetch('/api/summary')
      ]);
      const custData = await custRes.json();
      const sumData = await sumRes.json();
      setCustomers(custData);
      setSummary(sumData);
    } catch (err) {
      console.error('Failed to fetch data', err);
    }
  };

  const fetchSettings = async () => {
    try {
      const res = await fetch('/api/settings');
      const data = await res.json();
      if (data) setSettings(data);
    } catch (err) {
      console.error('Failed to fetch settings', err);
    }
  };

  const setupSpeechRecognition = () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognition.lang = lang === 'hi' ? 'hi-IN' : 'en-IN';
      recognition.continuous = false;
      recognition.interimResults = true;

      recognition.onresult = (event: any) => {
        let currentTranscript = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          currentTranscript += event.results[i][0].transcript;
        }
        setTranscript(currentTranscript);
      };

      recognition.onend = () => {
        setIsListening(false);
        if (transcript.trim().length > 0) {
          processTranscript(transcript);
        }
      };

      recognition.onerror = (event: any) => {
        console.warn('Speech recognition error', event.error);
        setIsListening(false);
        if (event.error === 'not-allowed') {
          setStatusMessage(lang === 'hi' ? 'Mic permission denied. Kripya type karein.' : 'Mic permission denied. Please type.');
          setManualInputOpen(true);
        }
      };

      recognitionRef.current = recognition;
    }
  };

  const toggleListening = () => {
    if (!recognitionRef.current) {
      setManualInputOpen(true);
      return;
    }
    if (isListening) {
      recognitionRef.current.stop();
      setIsListening(false);
    } else {
      setTranscript('');
      setParseResult(null);
      setShowConfirmation(false);
      try {
        recognitionRef.current.start();
        setIsListening(true);
        setStatusMessage(lang === 'hi' ? 'Sun rahe hain... Boliye!' : 'Listening... Speak now!');
      } catch (e) {
        console.error(e);
        setManualInputOpen(true);
      }
    }
  };

  const speakText = (text: string) => {
    if (!voiceEnabled || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = lang === 'hi' ? 'hi-IN' : 'en-IN';
    utterance.rate = 1.0;
    window.speechSynthesis.speak(utterance);
  };

  const processTranscript = async (textToProcess: string) => {
    if (!textToProcess.trim()) return;
    setStatusMessage(lang === 'hi' ? 'Samajh rahe hain...' : 'Processing...');
    try {
      const res = await fetch('/api/parse', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ transcript: textToProcess })
      });
      const result: ParseResult = await res.json();
      setParseResult(result);

      if (result.confidence < 0.7 || result.intent === 'unknown' || (result.intent !== 'query_all' && !result.customer)) {
        const msg = lang === 'hi' ? 'Samajh nahi aaya, kripya dobara boliye' : 'Could not understand, please repeat';
        setStatusMessage(msg);
        speakText(msg);
        return;
      }

      if (result.intent === 'query_all') {
        const msg = lang === 'hi' ? `Sabka kul baaki ${summary.total_pending} rupaye hai.` : `Total pending balance is ${summary.total_pending} rupees.`;
        speakText(msg);
        setStatusMessage(`Kul baaki: ₹${summary.total_pending}`);
        setActiveTab('home');
      } else if (result.intent === 'query_balance') {
        const cust = customers.find(c => c.name.toLowerCase() === result.customer?.toLowerCase());
        if (cust) {
          const msg = lang === 'hi' ? `${cust.name} ka ${cust.balance} rupaye baaki hai.` : `${cust.name} balance is ${cust.balance} rupees.`;
          speakText(msg);
          setStatusMessage(`${cust.name} baaki: ₹${cust.balance}`);
          openCustomerDetails(cust.id);
        } else {
          const msg = lang === 'hi' ? `${result.customer} naam ka koi grahak nahi mila.` : `Customer ${result.customer} not found.`;
          speakText(msg);
          setStatusMessage(msg);
        }
      } else if (result.intent === 'add_credit' || result.intent === 'add_payment') {
        if (!result.amount || !result.customer) {
          const msg = lang === 'hi' ? 'Rashi ya naam spasht nahi hai.' : 'Amount or customer missing.';
          setStatusMessage(msg);
          speakText(msg);
          return;
        }
        setShowConfirmation(true);
        const actionName = result.intent === 'add_credit' ? (lang === 'hi' ? 'Udhaar' : 'Credit') : (lang === 'hi' ? 'Jama' : 'Payment');
        speakText(`${result.customer} - ${result.amount} rupaye ${actionName}. Sahi hai?`);
        setStatusMessage(lang === 'hi' ? 'Kripya confirm karein.' : 'Please confirm.');
      }
    } catch (err) {
      console.error(err);
      setStatusMessage('Parsing error.');
    }
  };

  const handleConfirmAction = async () => {
    if (!parseResult || !parseResult.customer || parseResult.amount === null) return;
    const type = parseResult.intent === 'add_credit' ? 'credit' : 'payment';
    try {
      const res = await fetch('/api/entries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customer: parseResult.customer,
          amount: parseResult.amount,
          type,
          transcript
        })
      });
      const data = await res.json();
      if (data.success) {
        setCustomers(data.customers);
        setSummary(data.summary);
        setShowConfirmation(false);
        setLastActionText(`${parseResult.customer} ka ₹${parseResult.amount} ${type === 'credit' ? 'udhaar' : 'jama'} save ho gaya.`);
        speakText(lang === 'hi' ? 'Entry save ho gayi.' : 'Entry saved.');
        setStatusMessage(lang === 'hi' ? 'Entry save ho gayi!' : 'Entry saved successfully!');
        setTranscript('');
      }
    } catch (err) {
      console.error(err);
      setStatusMessage('Save error.');
    }
  };

  const handleUndo = async () => {
    try {
      const res = await fetch('/api/entries/undo', { method: 'POST' });
      const data = await res.json();
      if (data.success) {
        setCustomers(data.customers);
        setSummary(data.summary);
        setLastActionText(`Aakhri entry undo ho gayi (${data.undone.amount}).`);
        speakText(lang === 'hi' ? 'Aakhri entry hata di gayi.' : 'Last entry undone.');
        setStatusMessage(lang === 'hi' ? 'Aakhri entry undo kar di gayi.' : 'Last entry undone.');
      } else {
        setStatusMessage(lang === 'hi' ? 'Undo ke liye koi entry nahi hai.' : 'No entries to undo.');
      }
    } catch (err) {
      console.error(err);
    }
  };

  const openCustomerDetails = async (id: number) => {
    try {
      const res = await fetch(`/api/customers/${id}`);
      const data = await res.json();
      setSelectedCustomer(data);
      setActiveTab('history' as any);
    } catch (err) {
      console.error(err);
    }
  };

  const sendWhatsAppReminder = (customerName: string, balance: number, phone?: string) => {
    const upiLink = `upi://pay?pa=${encodeURIComponent(settings.upi_id)}&pn=${encodeURIComponent(settings.shop_name)}&am=${balance}&cu=INR`;
    const text = `Namaste ${customerName} ji, aapka ${settings.shop_name} par ₹${balance} udhaar baaki hai. Kripya is UPI link se bhugtan karein: ${upiLink} - Dhanyawad! (${settings.owner_name})`;
    const url = `https://wa.me/${phone ? phone.replace(/\D/g, '') : ''}?text=${encodeURIComponent(text)}`;
    window.open(url, '_blank');
  };

  const filteredCustomers = customers.filter(c => {
    const matchesSearch = c.name.toLowerCase().includes(searchQuery.toLowerCase()) || (c.phone && c.phone.includes(searchQuery));
    if (!matchesSearch) return false;
    if (customerFilter === 'pending') return c.balance > 0;
    if (customerFilter === 'clear') return c.balance <= 0;
    return true;
  });

  // ==================== RENDER LANDING PAGE ====================
  if (view === 'landing') {
    return (
      <div className="min-h-screen bg-[#FAF8F3] dark:bg-[#0b1310] text-[#1A1A1A] dark:text-[#F3F4F6] font-sans selection:bg-[#F59E0B] selection:text-white">
        
        {/* Sticky Navbar */}
        <header className="sticky top-0 z-50 bg-[#FAF8F3]/90 dark:bg-[#0b1310]/90 backdrop-blur-md border-b border-[#0F5132]/10 dark:border-white/10 px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5 cursor-pointer" onClick={() => navigateTo('landing')}>
            <div className="w-10 h-10 rounded-2xl bg-[#0F5132] text-white flex items-center justify-center font-black text-xl shadow-md">
              🎙️
            </div>
            <span className="text-xl font-extrabold tracking-tight text-[#0F5132] dark:text-emerald-400">Voice Khata</span>
          </div>

          <nav className="hidden md:flex items-center gap-8 text-sm font-semibold text-slate-600 dark:text-slate-300">
            <a href="#how-it-works" className="hover:text-[#0F5132] dark:hover:text-emerald-400 transition-colors">How it works</a>
            <a href="#features" className="hover:text-[#0F5132] dark:hover:text-emerald-400 transition-colors">Features</a>
            <a href="#demo" className="hover:text-[#0F5132] dark:hover:text-emerald-400 transition-colors">Live Demo</a>
            <a href="#faq" className="hover:text-[#0F5132] dark:hover:text-emerald-400 transition-colors">FAQ</a>
          </nav>

          <div className="flex items-center gap-3">
            <button
              onClick={() => setDarkMode(!darkMode)}
              className="p-2 rounded-xl bg-slate-200/60 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-300 transition"
              title="Toggle Theme"
            >
              {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <button
              onClick={() => navigateTo('app')}
              className="px-5 py-2.5 bg-[#F59E0B] hover:bg-[#d97706] text-white text-sm font-bold rounded-2xl shadow-lg hover:shadow-xl transition flex items-center gap-2"
            >
              <span>Open App</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Hero Section */}
        <section className="px-6 pt-16 pb-20 max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="lg:col-span-7 flex flex-col gap-6"
          >
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#0F5132]/10 dark:bg-emerald-950/50 text-[#0F5132] dark:text-emerald-400 text-xs font-bold w-fit">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Voice-First Digital Udhaar Notebook for India</span>
            </div>

            <h1 className="text-4xl sm:text-6xl font-black tracking-tight leading-[1.1] text-slate-900 dark:text-white">
              Bolo, aur hisaab ho gaya. <br />
              <span className="text-[#0F5132] dark:text-emerald-400">Your udhaar ledger, now just a voice away.</span>
            </h1>

            <p className="text-lg text-slate-600 dark:text-slate-300 max-w-xl font-medium leading-relaxed">
              Ditching paper notebooks for Indian kirana store owners. Speak in Hindi or Hinglish to record credits, check balances, and collect payments instantly.
            </p>

            <div className="flex flex-col sm:flex-row gap-4 pt-2">
              <button
                onClick={() => navigateTo('app')}
                className="px-8 py-4 bg-[#F59E0B] hover:bg-[#d97706] text-white font-extrabold text-base rounded-2xl shadow-xl hover:shadow-2xl transition flex items-center justify-center gap-3"
              >
                <Mic className="w-5 h-5" />
                <span>Start Speaking Now</span>
              </button>
              <a
                href="#demo"
                className="px-8 py-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white font-bold text-base rounded-2xl hover:bg-slate-50 transition flex items-center justify-center"
              >
                Watch Interactive Demo
              </a>
            </div>

            <div className="flex items-center gap-6 pt-6 text-xs font-bold text-slate-500 dark:text-slate-400">
              <div className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-[#0F5132] dark:text-emerald-400" />
                <span>100% Free & Secure</span>
              </div>
              <div className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-[#0F5132] dark:text-emerald-400" />
                <span>Works in Hindi & Hinglish</span>
              </div>
              <div className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-[#0F5132] dark:text-emerald-400" />
                <span>Zero Typing Needed</span>
              </div>
            </div>
          </motion.div>

          {/* Interactive Phone Mockup Hero Preview */}
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="lg:col-span-5 flex justify-center"
          >
            <div className="w-full max-w-sm bg-[#0F5132] rounded-[40px] p-4 shadow-2xl border-4 border-slate-800 dark:border-slate-700 text-white relative">
              <div className="absolute top-4 left-1/2 transform -translate-x-1/2 w-32 h-4 bg-slate-900 rounded-full"></div>
              
              <div className="mt-8 bg-[#FAF8F3] dark:bg-slate-900 rounded-[32px] p-5 text-slate-900 dark:text-white min-h-[480px] flex flex-col justify-between shadow-inner">
                <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
                  <div className="font-extrabold text-sm text-[#0F5132] dark:text-emerald-400">Shri Ganesh Kirana</div>
                  <div className="text-xs font-bold bg-amber-100 text-amber-800 px-2 py-0.5 rounded-full">Live Demo</div>
                </div>

                <div className="flex flex-col gap-3 my-auto">
                  <div className="bg-amber-50 border border-amber-200 rounded-2xl p-3 text-xs text-amber-900 italic font-medium">
                    "Ramesh ko 500 rupaye ka udhaar diya"
                  </div>

                  <div className="bg-white dark:bg-slate-800 rounded-2xl p-4 shadow-sm border border-slate-200 dark:border-slate-700 flex flex-col gap-2">
                    <div className="flex justify-between text-xs text-slate-500 font-bold uppercase">
                      <span>Customer</span>
                      <span>Amount</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="font-black text-base text-[#0F5132] dark:text-emerald-400">Ramesh</span>
                      <span className="font-black text-xl text-slate-900 dark:text-white">₹500</span>
                    </div>
                    <div className="text-[11px] font-bold bg-red-100 text-red-700 px-2 py-0.5 rounded-full w-fit">
                      Udhaar Added
                    </div>
                  </div>
                </div>

                <div className="flex flex-col items-center gap-3">
                  <div className="w-16 h-16 rounded-full bg-[#F59E0B] flex items-center justify-center shadow-lg animate-pulse">
                    <Mic className="w-8 h-8 text-white" />
                  </div>
                  <span className="text-xs font-bold text-slate-500">Tap mic & speak</span>
                </div>
              </div>
            </div>
          </motion.div>
        </section>

        {/* Problem Strip */}
        <section className="bg-[#0F5132] text-white py-16 px-6">
          <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="flex flex-col gap-3 p-6 rounded-3xl bg-white/5 border border-white/10">
              <div className="w-10 h-10 rounded-xl bg-[#F59E0B] flex items-center justify-center font-bold text-white">01</div>
              <h3 className="text-lg font-bold">Paper Notebooks Get Lost</h3>
              <p className="text-sm text-slate-300 leading-relaxed">Traditional diaries get torn, spilled on, or misplaced, leading to permanent financial loss.</p>
            </div>
            <div className="flex flex-col gap-3 p-6 rounded-3xl bg-white/5 border border-white/10">
              <div className="w-10 h-10 rounded-xl bg-[#F59E0B] flex items-center justify-center font-bold text-white">02</div>
              <h3 className="text-lg font-bold">Manual Typing is Slow</h3>
              <p className="text-sm text-slate-300 leading-relaxed">Shopkeepers are busy serving customers. Opening apps and typing names and numbers wastes precious time.</p>
            </div>
            <div className="flex flex-col gap-3 p-6 rounded-3xl bg-white/5 border border-white/10">
              <div className="w-10 h-10 rounded-xl bg-[#F59E0B] flex items-center justify-center font-bold text-white">03</div>
              <h3 className="text-lg font-bold">Awkward Payment Reminders</h3>
              <p className="text-sm text-slate-300 leading-relaxed">Chasing customers for pending udhaar causes friction. Automated WhatsApp UPI reminders solve it gracefully.</p>
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section id="how-it-works" className="py-24 px-6 max-w-6xl mx-auto">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white">How Voice Khata Works</h2>
            <p className="text-slate-600 dark:text-slate-300 mt-3 font-medium">As simple as talking to your assistant in Hindi or Hinglish.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
            <div className="bg-white dark:bg-slate-900 p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col items-center text-center">
              <div className="w-16 h-16 rounded-2xl bg-[#0F5132]/10 text-[#0F5132] dark:text-emerald-400 flex items-center justify-center text-2xl font-black mb-6">
                🎙️
              </div>
              <h3 className="text-xl font-bold mb-2">1. Bolo (Speak)</h3>
              <p className="text-sm text-slate-600 dark:text-slate-400">Tap the big saffron mic and speak naturally: "Ramesh ko 500 ka udhaar diya".</p>
            </div>
            <div className="bg-white dark:bg-slate-900 p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col items-center text-center">
              <div className="w-16 h-16 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center text-2xl font-black mb-6">
                ⚡
              </div>
              <h3 className="text-xl font-bold mb-2">2. Confirm Karo</h3>
              <p className="text-sm text-slate-600 dark:text-slate-400">AI extracts customer, amount, and intent instantly. Review on the confirmation card.</p>
            </div>
            <div className="bg-white dark:bg-slate-900 p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col items-center text-center">
              <div className="w-16 h-16 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center text-2xl font-black mb-6">
                📈
              </div>
              <h3 className="text-xl font-bold mb-2">3. Balance Dekho</h3>
              <p className="text-sm text-slate-600 dark:text-slate-400">Running balances update automatically. Send WhatsApp UPI reminders with 1 click.</p>
            </div>
          </div>
        </section>

        {/* Feature Grid */}
        <section id="features" className="py-20 px-6 bg-white dark:bg-slate-950 border-y border-slate-200 dark:border-slate-800">
          <div className="max-w-6xl mx-auto">
            <div className="text-center max-w-2xl mx-auto mb-16">
              <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white">Built for Kirana Superpowers</h2>
              <p className="text-slate-600 dark:text-slate-300 mt-3 font-medium">Everything you need to run your shop ledger effortlessly.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              <div className="p-6 rounded-3xl bg-[#FAF8F3] dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                <Globe className="w-8 h-8 text-[#0F5132] dark:text-emerald-400 mb-4" />
                <h3 className="text-lg font-bold mb-2">Hindi & Hinglish Voice</h3>
                <p className="text-sm text-slate-600 dark:text-slate-400">Advanced speech recognition tuned specifically for Indian retail terminology and names.</p>
              </div>
              <div className="p-6 rounded-3xl bg-[#FAF8F3] dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                <Wallet className="w-8 h-8 text-[#0F5132] dark:text-emerald-400 mb-4" />
                <h3 className="text-lg font-bold mb-2">Instant Balance Updates</h3>
                <p className="text-sm text-slate-600 dark:text-slate-400">Never calculate manually. Running udhaar and payment balances update in milliseconds.</p>
              </div>
              <div className="p-6 rounded-3xl bg-[#FAF8F3] dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                <RotateCcw className="w-8 h-8 text-[#0F5132] dark:text-emerald-400 mb-4" />
                <h3 className="text-lg font-bold mb-2">One-Tap Undo</h3>
                <p className="text-sm text-slate-600 dark:text-slate-400">Made a mistake? Instantly undo the last recorded entry with a single tap.</p>
              </div>
              <div className="p-6 rounded-3xl bg-[#FAF8F3] dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                <Users className="w-8 h-8 text-[#0F5132] dark:text-emerald-400 mb-4" />
                <h3 className="text-lg font-bold mb-2">Fuzzy Name Matching</h3>
                <p className="text-sm text-slate-600 dark:text-slate-400">Smart duplicate prevention. Ramesh, Rameshh, and R. Kumar map to the right profile automatically.</p>
              </div>
              <div className="p-6 rounded-3xl bg-[#FAF8F3] dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                <MessageCircle className="w-8 h-8 text-[#0F5132] dark:text-emerald-400 mb-4" />
                <h3 className="text-lg font-bold mb-2">WhatsApp UPI Reminders</h3>
                <p className="text-sm text-slate-600 dark:text-slate-400">Send polite payment reminders with embedded UPI QR deep links straight to customer WhatsApp.</p>
              </div>
              <div className="p-6 rounded-3xl bg-[#FAF8F3] dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                <ShieldCheck className="w-8 h-8 text-[#0F5132] dark:text-emerald-400 mb-4" />
                <h3 className="text-lg font-bold mb-2">Zero Signup Required</h3>
                <p className="text-sm text-slate-600 dark:text-slate-400">Open and start recording immediately. Secure local database storage with CSV export.</p>
              </div>
            </div>
          </div>
        </section>

        {/* Live Interactive Demo Section embedding App */}
        <section id="demo" className="py-24 px-6 max-w-5xl mx-auto">
          <div className="text-center mb-12">
            <div className="inline-block px-3 py-1 rounded-full bg-amber-100 text-amber-800 text-xs font-bold mb-3">Interactive Sandbox</div>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white">Try Voice Khata Right Now</h2>
            <p className="text-slate-600 dark:text-slate-300 mt-2 font-medium">Test out the live voice ledger experience below.</p>
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-[32px] border-2 border-[#0F5132]/20 shadow-2xl p-6 sm:p-10">
            {/* Embedded Mini App View */}
            <div className="flex flex-col gap-6">
              <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#0F5132] text-white flex items-center justify-center font-bold">🛒</div>
                  <div>
                    <h3 className="font-extrabold text-base">{settings.shop_name}</h3>
                    <p className="text-xs text-slate-500">Live Interactive Ledger</p>
                  </div>
                </div>
                <button
                  onClick={() => navigateTo('app')}
                  className="px-4 py-2 bg-[#0F5132] text-white text-xs font-bold rounded-xl hover:bg-[#0a3622] transition"
                >
                  Open Full App →
                </button>
              </div>

              {/* Summary Strip */}
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-red-50 dark:bg-red-950/30 p-4 rounded-2xl border border-red-100">
                  <div className="text-xs font-bold text-red-700 uppercase">Total Udhaar Baaki</div>
                  <div className="text-2xl font-black text-red-600 mt-1">₹{summary.total_pending}</div>
                </div>
                <div className="bg-emerald-50 dark:bg-emerald-950/30 p-4 rounded-2xl border border-emerald-100">
                  <div className="text-xs font-bold text-emerald-700 uppercase">Total Vasool</div>
                  <div className="text-2xl font-black text-emerald-600 mt-1">₹{summary.total_payment}</div>
                </div>
              </div>

              {/* Demo Mic Action */}
              <div className="bg-[#FAF8F3] dark:bg-slate-800 p-8 rounded-3xl border border-slate-200 dark:border-slate-700 flex flex-col items-center text-center">
                <button
                  onClick={() => navigateTo('app')}
                  className="w-24 h-24 rounded-full bg-[#F59E0B] hover:bg-[#d97706] text-white flex items-center justify-center shadow-xl animate-pulse cursor-pointer"
                >
                  <Mic className="w-10 h-10" />
                </button>
                <div className="mt-4 text-sm font-bold text-slate-700 dark:text-slate-300">
                  Tap to launch full voice assistant & ledger
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* FAQ Section */}
        <section id="faq" className="py-20 px-6 max-w-4xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white">Frequently Asked Questions</h2>
          </div>

          <div className="flex flex-col gap-4">
            {[
              { q: "Kya yeh app Hindi aur English dono samajhti hai?", a: "Haan! Aap Hindi, Hinglish ya English mein bol sakte hain, jaise 'Ramesh ko 500 ka udhaar diya'." },
              { q: "Kya mera data secure hai?", a: "Bilkul. Aapka sara data aapke device aur secure local database mein encrypt hoke rehta hai, aur aap jab chahein CSV export kar sakte hain."},
              { q: "Kya iske liye koi subscription dena padta hai?", a: "Nahi, Voice Khata 100% free hai Indian kirana store owners ke liye." },
              { q: "Agar mic kaam na kare toh kya karein?", a: "Aap typed-input fallback box ka use karke text se bhi entries turant daal sakte hain." }
            ].map((faq, idx) => (
              <div key={idx} className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
                <button
                  onClick={() => setFaqOpen(faqOpen === idx ? null : idx)}
                  className="w-full px-6 py-4 text-left font-bold text-slate-900 dark:text-white flex justify-between items-center"
                >
                  <span>{faq.q}</span>
                  <ChevronDown className={`w-5 h-5 transition-transform ${faqOpen === idx ? 'rotate-180' : ''}`} />
                </button>
                {faqOpen === idx && (
                  <div className="px-6 pb-4 text-sm text-slate-600 dark:text-slate-400 font-medium leading-relaxed">
                    {faq.a}
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>

        {/* Final CTA Band */}
        <section className="bg-[#0F5132] text-white py-20 px-6 text-center">
          <div className="max-w-3xl mx-auto flex flex-col items-center gap-6">
            <h2 className="text-3xl sm:text-5xl font-black tracking-tight">Ab purani diary chodho, voice se hisaab karo.</h2>
            <p className="text-slate-200 text-base font-medium">Join thousands of smart kirana shopkeepers across India.</p>
            <button
              onClick={() => navigateTo('app')}
              className="px-8 py-4 bg-[#F59E0B] hover:bg-[#d97706] text-white font-extrabold text-lg rounded-2xl shadow-2xl transition flex items-center gap-2 mt-4"
            >
              <span>Launch Voice Khata App</span>
              <ArrowRight className="w-5 h-5" />
            </button>
          </div>
        </section>

        {/* Footer */}
        <footer className="bg-white dark:bg-slate-950 border-t border-slate-200 dark:border-slate-800 py-12 px-6">
          <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-6">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-[#0F5132] text-white flex items-center justify-center font-bold">🎙️</div>
              <span className="font-extrabold text-lg text-[#0F5132] dark:text-emerald-400">Voice Khata</span>
            </div>
            <div className="text-xs text-slate-500 font-medium">
              © 2026 Voice Khata Inc. Built with craft & precision for Indian retailers.
            </div>
            <div className="flex gap-6 text-xs font-bold text-slate-600 dark:text-slate-400">
              <a href="#" className="hover:underline">Privacy</a>
              <a href="#" className="hover:underline">Terms</a>
              <a href="#" className="hover:underline">Support</a>
            </div>
          </div>
        </footer>

      </div>
    );
  }

  // ==================== RENDER APP DASHBOARD (/app) ====================
  return (
    <div className="min-h-screen bg-[#FAF8F3] dark:bg-[#0b1310] text-[#1A1A1A] dark:text-[#F3F4F6] flex flex-col font-sans pb-28 selection:bg-[#F59E0B] selection:text-white">
      
      {/* Top App Bar */}
      <header className="bg-[#0F5132] text-white shadow-lg sticky top-0 z-30 px-4 py-3.5 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button 
            onClick={() => navigateTo('landing')}
            className="p-1.5 rounded-lg bg-emerald-900/60 hover:bg-emerald-900 text-white transition text-xs font-bold flex items-center gap-1"
            title="Back to Home"
          >
            ← Home
          </button>
          <div className="flex items-center gap-2">
            <Store className="w-5 h-5 text-amber-400" />
            <h1 className="text-base font-extrabold tracking-tight">{settings.shop_name}</h1>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <button 
            onClick={() => setLang(lang === 'hi' ? 'en' : 'hi')}
            className="flex items-center gap-1 text-xs bg-emerald-900/60 hover:bg-emerald-900 px-2.5 py-1.5 rounded-xl font-bold transition text-amber-300"
          >
            <Globe className="w-3.5 h-3.5" />
            <span>{lang === 'hi' ? 'English' : 'हिंदी'}</span>
          </button>
          <button 
            onClick={() => setVoiceEnabled(!voiceEnabled)} 
            className="p-2 rounded-xl bg-emerald-900/60 hover:bg-emerald-900 transition"
            title={voiceEnabled ? "Voice Enabled" : "Voice Muted"}
          >
            {voiceEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>
          <button
            onClick={() => setDarkMode(!darkMode)}
            className="p-2 rounded-xl bg-emerald-900/60 hover:bg-emerald-900 transition"
          >
            {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 max-w-xl w-full mx-auto p-4 flex flex-col gap-5">
        
        {/* Summary Cards */}
        <div className="grid grid-cols-3 gap-3">
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-3.5 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between">
            <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wide">Total Baaki</div>
            <div className="text-lg font-black text-red-600 mt-1">₹{summary.total_pending}</div>
            <div className="text-[10px] text-slate-400 mt-1">{summary.total_customers} Grahak</div>
          </div>
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-3.5 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between">
            <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wide">Total Vasool</div>
            <div className="text-lg font-black text-emerald-600 mt-1">₹{summary.total_payment}</div>
            <div className="text-[10px] text-slate-400 mt-1">Jama</div>
          </div>
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-3.5 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between">
            <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wide">Ledger Export</div>
            <a 
              href="/api/export/csv" 
              download 
              className="mt-1 flex items-center justify-center gap-1 bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100 text-amber-800 dark:text-amber-300 text-xs font-bold py-1.5 px-2 rounded-xl border border-amber-200 dark:border-amber-900 transition"
            >
              <Download className="w-3.5 h-3.5" />
              <span>CSV</span>
            </a>
            <div className="text-[10px] text-slate-400 mt-1">Backup</div>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex bg-slate-200/70 dark:bg-slate-800 p-1.5 rounded-2xl">
          <button 
            onClick={() => { setActiveTab('home'); setSelectedCustomer(null); }}
            className={`flex-1 py-2 text-xs font-extrabold rounded-xl transition ${activeTab === 'home' ? 'bg-white dark:bg-slate-900 text-[#0F5132] dark:text-emerald-400 shadow-sm' : 'text-slate-600 dark:text-slate-400'}`}
          >
            🎙️ Voice Assistant
          </button>
          <button 
            onClick={() => setActiveTab('customers')}
            className={`flex-1 py-2 text-xs font-extrabold rounded-xl transition ${activeTab === 'customers' ? 'bg-white dark:bg-slate-900 text-[#0F5132] dark:text-emerald-400 shadow-sm' : 'text-slate-600 dark:text-slate-400'}`}
          >
            👥 Grahak ({customers.length})
          </button>
          <button 
            onClick={() => setActiveTab('settings')}
            className={`flex-1 py-2 text-xs font-extrabold rounded-xl transition ${activeTab === 'settings' ? 'bg-white dark:bg-slate-900 text-[#0F5132] dark:text-emerald-400 shadow-sm' : 'text-slate-600 dark:text-slate-400'}`}
          >
            ⚙️ Settings
          </button>
        </div>

        {/* Tab 1: Voice Assistant */}
        {activeTab === 'home' && (
          <div className="flex flex-col gap-5 animate-fadeIn">
            
            {/* Hero Mic Card */}
            <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-sm border border-slate-200 dark:border-slate-800 p-6 flex flex-col items-center text-center relative overflow-hidden">
              <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-[#0F5132] via-[#F59E0B] to-[#0F5132]"></div>

              <div className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-6">
                {lang === 'hi' ? '🎙️ Mic dabayein aur boliye' : '🎙️ Tap mic and speak entry'}
              </div>

              {/* Big Saffron Mic Button with Pulse Ring */}
              <div className="relative flex items-center justify-center my-2">
                {isListening && (
                  <div className="absolute w-36 h-36 rounded-full bg-red-400/30 animate-ping"></div>
                )}
                <button
                  onClick={toggleListening}
                  className={`w-32 h-32 rounded-full flex items-center justify-center shadow-2xl transition transform active:scale-95 cursor-pointer z-10 ${
                    isListening 
                      ? 'bg-red-600 text-white animate-pulse' 
                      : 'bg-[#F59E0B] hover:bg-[#d97706] text-white ring-8 ring-amber-100 dark:ring-amber-950/50'
                  }`}
                  title="Tap to speak"
                >
                  {isListening ? <MicOff className="w-14 h-14" /> : <Mic className="w-14 h-14" />}
                </button>
              </div>

              <div className="mt-5 text-sm font-bold text-slate-800 dark:text-slate-200 h-8 flex items-center justify-center">
                {statusMessage}
              </div>

              {/* Live Transcript Bubble */}
              {transcript && (
                <motion.div 
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mt-3 w-full bg-amber-50 dark:bg-amber-950/30 rounded-2xl p-4 border border-amber-200 dark:border-amber-900 text-left shadow-inner"
                >
                  <div className="text-[11px] font-bold text-amber-800 dark:text-amber-300 mb-1 uppercase">Suna gaya (Transcript):</div>
                  <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 italic">"{transcript}"</div>
                </motion.div>
              )}

              {/* Typed Input Fallback */}
              <div className="mt-4">
                <button 
                  onClick={() => setManualInputOpen(!manualInputOpen)}
                  className="text-xs text-[#0F5132] dark:text-emerald-400 hover:underline font-bold flex items-center gap-1"
                >
                  <Keyboard className="w-3.5 h-3.5" />
                  <span>{manualInputOpen ? "Keyboard band karein" : "Mic kaam nahi kar raha? Type karein"}</span>
                </button>
              </div>

              {manualInputOpen && (
                <div className="mt-3 w-full flex gap-2">
                  <input
                    type="text"
                    value={manualText}
                    onChange={(e) => setManualText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && manualText.trim()) {
                        setTranscript(manualText);
                        processTranscript(manualText);
                        setManualText('');
                      }
                    }}
                    placeholder='e.g. "Ramesh ko 500 rupaye ka udhaar diya"'
                    className="flex-1 px-3.5 py-2.5 text-sm border border-slate-300 dark:border-slate-700 rounded-2xl focus:outline-none focus:ring-2 focus:ring-[#0F5132] bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                  <button
                    onClick={() => {
                      if (manualText.trim()) {
                        setTranscript(manualText);
                        processTranscript(manualText);
                        setManualText('');
                      }
                    }}
                    className="bg-[#0F5132] hover:bg-[#0a3622] text-white px-4 py-2.5 text-sm font-bold rounded-2xl transition shadow"
                  >
                    Bhejo
                  </button>
                </div>
              )}
            </div>

            {/* Confirmation Sheet / Card */}
            <AnimatePresence>
              {showConfirmation && parseResult && (
                <motion.div 
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 20 }}
                  className="bg-[#0F5132] text-white rounded-3xl shadow-2xl p-5 flex flex-col gap-4 border border-emerald-600"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs uppercase font-extrabold tracking-wider bg-emerald-800 px-3 py-1 rounded-full text-amber-300">
                      Entry Confirm Karein
                    </span>
                    <span className="text-xs font-medium text-emerald-200">Confidence: {Math.round(parseResult.confidence * 100)}%</span>
                  </div>

                  <div className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white rounded-2xl p-4 flex flex-col gap-3 shadow">
                    <div className="flex justify-between items-center">
                      <span className="text-xs text-slate-500 font-bold uppercase">Grahak (Customer)</span>
                      <span className="text-lg font-extrabold text-[#0F5132] dark:text-emerald-400">{parseResult.customer}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-xs text-slate-500 font-bold uppercase">Rashi (Amount)</span>
                      <span className="text-2xl font-black text-slate-900 dark:text-white">₹{parseResult.amount}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-xs text-slate-500 font-bold uppercase">Prakar (Type)</span>
                      <span className={`text-xs font-bold px-3 py-1 rounded-full ${parseResult.intent === 'add_credit' ? 'bg-red-100 text-red-700' : 'bg-emerald-100 text-emerald-700'}`}>
                        {parseResult.intent === 'add_credit' ? 'Udhaar (Gaya)' : 'Jama (Aaya)'}
                      </span>
                    </div>
                  </div>

                  <div className="flex gap-3">
                    <button
                      onClick={() => { setShowConfirmation(false); setStatusMessage('Cancel kiya gaya.'); }}
                      className="flex-1 bg-emerald-900 hover:bg-emerald-950 text-white py-3 rounded-2xl font-bold flex items-center justify-center gap-2 transition"
                    >
                      <X className="w-5 h-5" />
                      <span>Edit / Cancel</span>
                    </button>
                    <button
                      onClick={handleConfirmAction}
                      className="flex-1 bg-[#F59E0B] hover:bg-[#d97706] text-white py-3 rounded-2xl font-extrabold flex items-center justify-center gap-2 shadow-lg transition"
                    >
                      <Check className="w-5 h-5" />
                      <span>Confirm & Save</span>
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Last Action Notification with Undo */}
            {lastActionText && !showConfirmation && (
              <div className="bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 text-emerald-800 dark:text-emerald-300 px-4 py-3 rounded-2xl text-sm font-bold flex items-center justify-between shadow-sm">
                <span>{lastActionText}</span>
                <button onClick={() => setLastActionText(null)} className="text-emerald-600 hover:text-emerald-900">
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            {/* Quick Command Guide */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col gap-2">
              <div className="text-xs font-extrabold text-slate-700 dark:text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                <HelpCircle className="w-4 h-4 text-[#0F5132] dark:text-emerald-400" />
                <span>Bolne ke tarike (Voice Examples):</span>
              </div>
              <ul className="text-xs text-slate-600 dark:text-slate-400 space-y-1.5 pl-4 list-disc font-medium">
                <li>"Ramesh ko 500 rupaye ka udhaar diya"</li>
                <li>"Sita ne do sau rupaye diye"</li>
                <li>"Ramesh ka kitna baaki hai"</li>
                <li>"Sabka hisaab batao"</li>
              </ul>
            </div>

          </div>
        )}

        {/* Tab 2: Customers List */}
        {activeTab === 'customers' && (
          <div className="flex flex-col gap-4 animate-fadeIn">
            <div className="flex flex-col gap-2.5">
              <div className="relative">
                <Search className="w-5 h-5 text-slate-400 absolute left-3.5 top-3.5" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Grahak ka naam ya phone khojein..."
                  className="w-full pl-11 pr-4 py-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-[#0F5132] shadow-sm text-slate-900 dark:text-white"
                />
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => setCustomerFilter('all')}
                  className={`flex-1 py-2 text-xs font-bold rounded-xl transition ${customerFilter === 'all' ? 'bg-[#0F5132] text-white shadow' : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-800'}`}
                >
                  Sabhi ({customers.length})
                </button>
                <button
                  onClick={() => setCustomerFilter('pending')}
                  className={`flex-1 py-2 text-xs font-bold rounded-xl transition ${customerFilter === 'pending' ? 'bg-red-600 text-white shadow' : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-800'}`}
                >
                  Udhaar Baaki
                </button>
                <button
                  onClick={() => setCustomerFilter('clear')}
                  className={`flex-1 py-2 text-xs font-bold rounded-xl transition ${customerFilter === 'clear' ? 'bg-emerald-600 text-white shadow' : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-800'}`}
                >
                  Clear / Advance
                </button>
              </div>
            </div>

            <div className="flex flex-col gap-3">
              {filteredCustomers.length === 0 ? (
                <div className="text-center py-10 text-slate-400 text-sm bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800">Koi grahak nahi mila.</div>
              ) : (
                filteredCustomers.map(c => (
                  <div
                    key={c.id}
                    className="bg-white dark:bg-slate-900 rounded-2xl p-4 border border-slate-200 dark:border-slate-800 shadow-sm hover:shadow transition flex items-center justify-between"
                  >
                    <div 
                      onClick={() => openCustomerDetails(c.id)}
                      className="flex items-center gap-3.5 flex-1 cursor-pointer"
                    >
                      <div className="w-12 h-12 rounded-2xl bg-[#0F5132]/10 text-[#0F5132] dark:text-emerald-400 font-black flex items-center justify-center text-lg shadow-inner">
                        {c.name.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <div className="font-extrabold text-slate-900 dark:text-white text-base">{c.name}</div>
                        <div className="text-xs text-slate-500 dark:text-slate-400">{c.phone || 'Phone not added'}</div>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-3">
                      <div className="text-right cursor-pointer" onClick={() => openCustomerDetails(c.id)}>
                        <div className={`text-base font-black ${c.balance > 0 ? 'text-red-600' : 'text-emerald-600'}`}>
                          ₹{c.balance}
                        </div>
                        <div className="text-[10px] font-bold uppercase text-slate-400">
                          {c.balance > 0 ? 'Baaki' : 'Clear'}
                        </div>
                      </div>

                      {c.balance > 0 && (
                        <button
                          onClick={() => sendWhatsAppReminder(c.name, c.balance, c.phone)}
                          className="p-2.5 bg-emerald-50 dark:bg-emerald-950/40 hover:bg-emerald-100 text-emerald-700 dark:text-emerald-300 rounded-xl transition shadow-sm"
                          title="Send WhatsApp Reminder with UPI QR"
                        >
                          <MessageCircle className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* Customer Ledger History view */}
        {activeTab === ('history' as any) && selectedCustomer && (
          <div className="flex flex-col gap-4 animate-fadeIn">
            <div className="flex items-center justify-between bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
              <button
                onClick={() => setActiveTab('customers')}
                className="text-xs font-bold text-[#0F5132] dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-3 py-2 rounded-xl hover:bg-emerald-100 transition border border-emerald-200 dark:border-emerald-900"
              >
                ← Back to Grahak
              </button>
              <div className="text-right">
                <div className="text-sm font-bold text-slate-900 dark:text-white">{selectedCustomer.name}</div>
                <div className={`text-base font-black ${selectedCustomer.balance > 0 ? 'text-red-600' : 'text-emerald-600'}`}>
                  Kul Baaki: ₹{selectedCustomer.balance}
                </div>
              </div>
            </div>

            {selectedCustomer.balance > 0 && (
              <div className="bg-[#0F5132] text-white rounded-2xl p-4 flex items-center justify-between shadow-md">
                <div>
                  <div className="text-xs font-bold uppercase tracking-wider text-amber-300">WhatsApp Payment Link</div>
                  <div className="text-sm font-medium text-emerald-100">Send UPI payment reminder to {selectedCustomer.name}</div>
                </div>
                <button
                  onClick={() => sendWhatsAppReminder(selectedCustomer.name, selectedCustomer.balance, selectedCustomer.phone)}
                  className="bg-[#F59E0B] hover:bg-[#d97706] text-white px-4 py-2.5 rounded-xl font-bold text-xs flex items-center gap-1.5 shadow transition"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Send WhatsApp</span>
                </button>
              </div>
            )}

            <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 border border-slate-200 dark:border-slate-800 shadow-sm">
              <div className="text-xs font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider mb-3">
                Len-Den Itihas (Ledger History)
              </div>
              <div className="flex flex-col gap-3">
                {selectedCustomer.entries.length === 0 ? (
                  <div className="text-center py-6 text-slate-400 text-sm">Koi transaction nahi hai.</div>
                ) : (
                  selectedCustomer.entries.map((entry: Entry) => (
                    <div key={entry.id} className="flex items-center justify-between p-3 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${entry.type === 'credit' ? 'bg-red-100 text-red-700' : 'bg-emerald-100 text-emerald-700'}`}>
                            {entry.type === 'credit' ? 'Udhaar (Gaya)' : 'Jama (Aaya)'}
                          </span>
                          <span className="text-xs text-slate-400">
                            {new Date(entry.created_at).toLocaleDateString('hi-IN', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                        {entry.transcript && (
                          <div className="text-xs text-slate-600 dark:text-slate-300 italic mt-1">"{entry.transcript}"</div>
                        )}
                      </div>
                      <div className={`text-base font-black ${entry.type === 'credit' ? 'text-red-600' : 'text-emerald-600'}`}>
                        {entry.type === 'credit' ? '+' : '-'}₹{entry.amount}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

        {/* Tab 3: Settings */}
        {activeTab === 'settings' && (
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col gap-4 animate-fadeIn">
            <div className="text-base font-bold text-slate-900 dark:text-white border-b border-slate-100 dark:border-slate-800 pb-3 flex items-center gap-2">
              <Settings className="w-5 h-5 text-[#0F5132] dark:text-emerald-400" />
              <span>Dukaan ki Jankari (Store Settings)</span>
            </div>

            <form onSubmit={async (e) => {
              e.preventDefault();
              const res = await fetch('/api/settings', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(settings)
              });
              const data = await res.json();
              if (data) {
                setSettings(data);
                alert('Settings updated successfully!');
              }
            }} className="flex flex-col gap-3">
              <div>
                <label className="text-xs font-bold text-slate-600 dark:text-slate-400 uppercase">Dukaan Ka Naam</label>
                <input
                  type="text"
                  value={settings.shop_name}
                  onChange={(e) => setSettings({ ...settings, shop_name: e.target.value })}
                  className="mt-1 w-full px-3.5 py-2.5 border border-slate-300 dark:border-slate-700 rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-[#0F5132] bg-slate-50 dark:bg-slate-800 font-medium text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-600 dark:text-slate-400 uppercase">Dukaan Malik</label>
                <input
                  type="text"
                  value={settings.owner_name}
                  onChange={(e) => setSettings({ ...settings, owner_name: e.target.value })}
                  className="mt-1 w-full px-3.5 py-2.5 border border-slate-300 dark:border-slate-700 rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-[#0F5132] bg-slate-50 dark:bg-slate-800 font-medium text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-600 dark:text-slate-400 uppercase">UPI ID (For WhatsApp QR)</label>
                <input
                  type="text"
                  value={settings.upi_id}
                  onChange={(e) => setSettings({ ...settings, upi_id: e.target.value })}
                  className="mt-1 w-full px-3.5 py-2.5 border border-slate-300 dark:border-slate-700 rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-[#0F5132] bg-slate-50 dark:bg-slate-800 font-medium text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-600 dark:text-slate-400 uppercase">Phone Number</label>
                <input
                  type="text"
                  value={settings.phone}
                  onChange={(e) => setSettings({ ...settings, phone: e.target.value })}
                  className="mt-1 w-full px-3.5 py-2.5 border border-slate-300 dark:border-slate-700 rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-[#0F5132] bg-slate-50 dark:bg-slate-800 font-medium text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-600 dark:text-slate-400 uppercase">Address / Pata</label>
                <input
                  type="text"
                  value={settings.address}
                  onChange={(e) => setSettings({ ...settings, address: e.target.value })}
                  className="mt-1 w-full px-3.5 py-2.5 border border-slate-300 dark:border-slate-700 rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-[#0F5132] bg-slate-50 dark:bg-slate-800 font-medium text-slate-900 dark:text-white"
                />
              </div>
              <button
                type="submit"
                className="mt-3 bg-[#0F5132] hover:bg-[#0a3622] text-white font-bold py-3 rounded-2xl text-sm transition shadow"
              >
                Save Settings
              </button>
            </form>
          </div>
        )}

      </main>

      {/* Bottom App Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 py-3 px-6 flex justify-around items-center z-30 shadow-lg">
        <button
          onClick={() => { setActiveTab('home'); setSelectedCustomer(null); }}
          className={`flex flex-col items-center gap-1 transition ${activeTab === 'home' ? 'text-[#0F5132] dark:text-emerald-400 font-bold' : 'text-slate-400 hover:text-slate-600'}`}
        >
          <Mic className="w-5 h-5" />
          <span className="text-[11px]">Voice Assistant</span>
        </button>
        <button
          onClick={() => { setActiveTab('customers'); setSelectedCustomer(null); }}
          className={`flex flex-col items-center gap-1 transition ${activeTab === 'customers' ? 'text-[#0F5132] dark:text-emerald-400 font-bold' : 'text-slate-400 hover:text-slate-600'}`}
        >
          <Users className="w-5 h-5" />
          <span className="text-[11px]">Grahak</span>
        </button>
        <button
          onClick={() => { setActiveTab('settings'); setSelectedCustomer(null); }}
          className={`flex flex-col items-center gap-1 transition ${activeTab === 'settings' ? 'text-[#0F5132] dark:text-emerald-400 font-bold' : 'text-slate-400 hover:text-slate-600'}`}
        >
          <Settings className="w-5 h-5" />
          <span className="text-[11px]">Settings</span>
        </button>
      </nav>
    </div>
  );
}
