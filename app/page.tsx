"use client"

import { useEffect, useState } from 'react';
import { 
  PieChart, Pie, Cell, ResponsiveContainer, Tooltip as PieTooltip, Legend, 
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip as LineTooltip,
  BarChart, Bar
} from 'recharts';

// Palet warna yang lebih vibrant untuk UI Modern
const COLORS = [
    '#3b82f6', // Blue
    '#f97316', // Orange
    '#8b5cf6', // Violet
    '#ef4444', // Red
    '#10b981', // Emerald
    '#14b8a6', // Teal
    '#f59e0b'  // Amber
];

export default function Home() {
  // =========================================================================
  // STATE MANAGEMENT
  // =========================================================================
  const [apiUrl, setApiUrl] = useState<string>('');
  const [debugError, setDebugError] = useState<string | null>(null);
  const [token, setToken] = useState<string | null>(null);
  
  // States Authentikasi
  const [authMode, setAuthMode] = useState<'login'|'register'>('login');
  const [authForm, setAuthForm] = useState({ 
      name: '', 
      email: '', 
      password: '' 
  });

  // States Core Data
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  
  // States Pencatatan Transaksi
  const [form, setForm] = useState({ 
      jumlah: '', 
      catatan: '', 
      sumber: 'tunai', 
      user: 'Maulana' 
  });
  
  // States Settings Master Data & WhatsApp
  const [editMode, setEditMode] = useState(false);
  const [newBudget, setNewBudget] = useState('');
  const [newLimitKopi, setNewLimitKopi] = useState('');
  const [newTargetPensiun, setNewTargetPensiun] = useState('');
  const [newWaNumber, setNewWaNumber] = useState('');
  
  // States Simulasi Investasi
  const [invRate, setInvRate] = useState<number>(8);
  
  // States Modal Manajemen
  const [showModalRec, setShowModalRec] = useState(false);
  const [recForm, setRecForm] = useState({ 
      nama_tagihan: '', 
      jumlah: '', 
      tanggal_tagihan: '25', 
      sumber_dana: 'rekening' 
  });

  const [showModalGoal, setShowModalGoal] = useState(false);
  const [goalForm, setGoalForm] = useState({ 
      nama_target: '', 
      target_dana: '' 
  });

  // Fitur Time Travel Offset (Perpindahan Bulan)
  const [cycleOffset, setCycleOffset] = useState<number>(0); 

  // =========================================================================
  // LIFECYCLE & FETCHING DATA
  // =========================================================================
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const hostname = window.location.hostname;
      setApiUrl(`gdb-backend-production-7169.up.railway.app`);
      
      const savedToken = localStorage.getItem('gdb_token');
      if (savedToken) {
          setToken(savedToken);
      }
    }
  }, []);

  const loadData = async () => {
    if (!token || !apiUrl) return;
    
    try {
      const res = await fetch(`${apiUrl}/summary?offset=${cycleOffset}&t=${Date.now()}`, {
        headers: { 
            'Authorization': `Bearer ${token}`, 
            'Accept': 'application/json' 
        }
      });
      
      if (res.ok) {
        const json = await res.json();
        setData(json);
        
        // Memperbarui UI Master Settings
        setNewBudget(json.budget_awal?.toString() || '0');
        setNewLimitKopi(json.limit_kopi?.toString() || '0');
        setNewTargetPensiun(json.target_pensiun?.toString() || '1000000000');
        setNewWaNumber(json.whatsapp_number?.toString() || '');
        
        setDebugError(null);
      } else if (res.status === 401) { 
          handleLogout(); 
      } else {
          setDebugError(await res.text());
      }
    } catch (err: any) { 
        setDebugError(`Gagal menghubungi server Laravel. Detail: ${err.message}`); 
    }
  };

  useEffect(() => { 
      loadData(); 
  }, [token, cycleOffset, apiUrl]);

  // =========================================================================
  // HANDLERS API (DIPERBARUI UNTUK MENANGKAP ERROR LARAVEL)
  // =========================================================================
  const handleAuth = async (e: any) => {
    e.preventDefault();
    setLoading(true);
    
    const endpoint = authMode === 'login' ? '/login' : '/register';
    
    try {
        const res = await fetch(`${apiUrl}${endpoint}`, { 
          method: 'POST', 
          headers: { 'Content-Type': 'application/json' }, 
          body: JSON.stringify(authForm) 
        });
        
        const result = await res.json();
        
        if (res.ok) { 
            localStorage.setItem('gdb_token', result.token); 
            setToken(result.token); 
            setDebugError(null);
        } else { 
            alert(result.message || "Gagal masuk ke sistem"); 
        }
    } catch(err) { 
        alert("Gagal koneksi ke server. Pastikan Backend menyala."); 
    }
    setLoading(false);
  };

  const handleLogout = () => { 
      localStorage.removeItem('gdb_token'); 
      setToken(null); 
      setData(null); 
  };

  const apiCall = async (endpoint: string, body: any = {}, method: string = 'POST') => {
    setLoading(true);
    let successMessage = null;
    
    try {
        const res = await fetch(`${apiUrl}${endpoint}`, { 
          method: method, 
          headers: { 
              'Content-Type': 'application/json', 
              'Authorization': `Bearer ${token}` 
          }, 
          body: method !== 'GET' ? JSON.stringify(body) : undefined 
        });
        
        if (!res.ok) {
            const errText = await res.text();
            console.error("Backend Error Full:", errText);
            
            // SMART ERROR HANDLER: Menampilkan pesan asli dari Laravel ke layar
            try {
                const errJson = JSON.parse(errText);
                alert(`❌ Ditolak Backend:\n${errJson.message || JSON.stringify(errJson)}`);
            } catch (parseErr) {
                // Jika Laravel merespons dengan HTML Ignition (Error 500 Fatal)
                alert(`💥 Error Fatal Laravel (500).\nSilakan cek tab Console di Inspect Element atau terminal backend-mu!\n\nCuplikan:\n${errText.substring(0, 150)}...`);
            }

            setLoading(false); 
            return null;
        }

        const result = await res.json();
        if (result.message) {
            successMessage = result.message;
        }
        
        await loadData();
    } catch(err: any) { 
        alert(`Gagal memproses permintaan jaringan: ${err.message}`); 
    }
    
    setLoading(false);
    return successMessage;
  };

  // Fungsi Test WhatsApp
  const handleTestWA = async () => {
    if (!newWaNumber) return alert("Nomor WhatsApp belum diisi!");
    alert("Perintah test ping WhatsApp sedang dikirim ke backend...");
    const msg = await apiCall('/whatsapp/test', { number: newWaNumber });
    if (msg) alert(msg);
  };

  // Fungsi Transaksi
  const handleSpend = async (kat: string, isBekal = false) => {
    if (!form.jumlah || Number(form.jumlah) <= 0) return alert("Maaf, Nominal tidak boleh kosong!");
    
    await apiCall('/transactions', { 
        kategori: kat, 
        jumlah: form.jumlah, 
        catatan: form.catatan, 
        sumber_dana: form.sumber, 
        pencatat: form.user, 
        is_bekal: isBekal 
    });
    
    setForm({ ...form, jumlah: '', catatan: '' });
  };

  const handleBrewCoffee = async () => { 
      const msg = await apiCall('/kopi/seduh'); 
      if (msg) alert(msg); 
  };

  const handleTopupDarurat = async () => {
    const nominal = prompt("Masukkan nominal tabungan Dana Darurat hari ini:");
    if (nominal && Number(nominal) > 0) await apiCall('/emergency', { jumlah: nominal });
  };

  const handleAddRecurring = async () => {
    if (!recForm.nama_tagihan || !recForm.jumlah) return alert("Pastikan nama tagihan dan nominal terisi");
    
    await apiCall('/recurring', recForm); 
    setShowModalRec(false);
  };

  const handleDeleteRecurring = async (id: number) => {
    if (!confirm("Hapus tagihan ini?")) return;
    await apiCall(`/recurring/${id}`, {}, 'DELETE');
  };

  const handleTopupGoal = async (id: number, nama: string) => {
    const nominal = prompt(`Berapa uang yang disisihkan untuk target "${nama}" hari ini?`);
    if (nominal && Number(nominal) > 0) await apiCall('/goals/topup', { id, jumlah: nominal });
  };

  const handleExport = async () => {
    if (!token) return; 
    setLoading(true);
    
    try {
        const res = await fetch(`${apiUrl}/export`, { 
            method: 'GET', 
            headers: { 'Authorization': `Bearer ${token}` }
        });
        
        const blob = await res.blob(); 
        const url = window.URL.createObjectURL(blob); 
        const a = document.createElement('a'); 
        
        a.href = url; 
        a.download = 'Laporan_Master_GDB.csv'; 
        a.click(); 
        
        window.URL.revokeObjectURL(url);
    } catch (err) { 
        alert("Sistem gagal melakukan proses ekspor."); 
    }
    
    setLoading(false);
  };

  // Fungsi Kalkulator Investasi
  const generateInvestmentChart = () => {
    if (!data) return [];
    
    const monthlyDeposit = Math.max(0, Number(data.sisa_uang));
    if (monthlyDeposit === 0) return [];
    
    const monthlyRate = invRate / 100 / 12;
    const chartData = [];
    const checkYears = [1, 3, 5, 10, 15, 20]; 

    for (let i = 0; i < checkYears.length; i++) {
        const y = checkYears[i]; 
        const totalMonths = y * 12;
        let futureValue = 0;
        
        if (monthlyRate > 0) {
            futureValue = monthlyDeposit * ((Math.pow(1 + monthlyRate, totalMonths) - 1) / monthlyRate);
        } else {
            futureValue = monthlyDeposit * totalMonths;
        }
        
        const totalPrincipal = monthlyDeposit * totalMonths;
        const totalInterest = Math.max(0, futureValue - totalPrincipal);

        chartData.push({ 
            tahun: `${y} Thn`, 
            modal: Math.round(totalPrincipal), 
            bunga: Math.round(totalInterest), 
            total: Math.round(futureValue) 
        });
    }
    
    return chartData;
  };

  // =========================================================================
  // RENDER LAYAR: LOGIN
  // =========================================================================
  if (!token) {
      return (
        <div className="min-h-screen bg-[conic-gradient(at_top_left,_var(--tw-gradient-stops))] from-slate-900 via-slate-800 to-indigo-950 flex justify-center items-center p-6 text-slate-200 font-sans">
          <div className="bg-slate-900 p-10 rounded-[2.5rem] w-full max-w-md border border-slate-700 shadow-[0_20px_50px_rgba(0,0,0,0.5)]">
            <h1 className="text-4xl font-black text-center text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-emerald-400 mb-8 tracking-widest">
                GDB
            </h1>
            
            <form onSubmit={handleAuth} className="space-y-5">
              {authMode === 'register' ? (
                  <input 
                    required 
                    type="text" 
                    placeholder="Nama Keluarga" 
                    value={authForm.name} 
                    onChange={e => setAuthForm({...authForm, name: e.target.value})} 
                    className="w-full p-4 bg-slate-800 text-white rounded-2xl outline-none border border-slate-700 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all font-medium placeholder-slate-400" 
                  />
              ) : null}
              
              <input 
                required 
                type="email" 
                placeholder="Email Pengguna" 
                value={authForm.email} 
                onChange={e => setAuthForm({...authForm, email: e.target.value})} 
                className="w-full p-4 bg-slate-800 text-white rounded-2xl outline-none border border-slate-700 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all font-medium placeholder-slate-400" 
              />
              
              <input 
                required 
                type="password" 
                placeholder="Kata Sandi Keamanan" 
                value={authForm.password} 
                onChange={e => setAuthForm({...authForm, password: e.target.value})} 
                className="w-full p-4 bg-slate-800 text-white rounded-2xl outline-none border border-slate-700 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all font-medium placeholder-slate-400" 
              />
              
              <button 
                type="submit" 
                disabled={loading} 
                className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 p-4 rounded-2xl font-black text-white mt-6 transition-all shadow-[0_10px_20px_rgba(79,70,229,0.3)] hover:shadow-[0_10px_25px_rgba(79,70,229,0.5)] transform hover:-translate-y-1 uppercase tracking-wider"
              >
                {loading ? 'MEMPROSES...' : (authMode === 'login' ? 'OTORISASI MASUK' : 'DAFTARKAN SISTEM')}
              </button>
            </form>
            
            <p 
                className="text-center text-xs font-bold text-blue-400 mt-8 cursor-pointer hover:text-blue-300 transition-colors uppercase tracking-wider" 
                onClick={() => setAuthMode(authMode==='login' ? 'register' : 'login')}
            >
                {authMode === 'login' ? 'Belum Punya Akun? Daftar Di Sini' : 'Sudah Punya Akun? Kembali Login'}
            </p>
          </div>
        </div>
      );
  }

  // =========================================================================
  // RENDER LAYAR: DEBUG ERROR (Backend Mati)
  // =========================================================================
  if (debugError) {
      return (
        <div className="min-h-screen bg-slate-900 text-white p-6 flex flex-col justify-center max-w-md mx-auto">
          <h1 className="font-black text-xl text-red-500 mb-2">🚨 Sistem Backend Mengalami Masalah</h1>
          <div className="bg-black p-4 rounded-xl font-mono text-[10px] text-red-400 overflow-auto h-96 shadow-inner border border-red-900">
              <div dangerouslySetInnerHTML={{ __html: debugError }} />
          </div>
          <button 
            onClick={handleLogout} 
            className="mt-6 bg-slate-700 hover:bg-slate-600 p-4 rounded-xl font-bold transition-colors"
          >
            Hapus Sesi Aktif (Log Out)
          </button>
        </div>
      );
  }

  // =========================================================================
  // RENDER LAYAR: LOADING SINKRONISASI
  // =========================================================================
  if (!data) {
      return (
        <div className="min-h-screen bg-slate-900 text-white flex flex-col justify-center items-center font-bold">
            <div className="animate-spin text-4xl mb-4 text-blue-500">⚙️</div>
            <p className="animate-pulse tracking-widest uppercase text-xs text-slate-400">
                Mensinkronisasi Data Master...
            </p>
        </div>
      );
  }

  // Persiapan Variabel UI
  const totalBudgetBulanIni = Number(data.budget_awal) + Number(data.pemasukan_tambahan);
  const persentaseBudget = totalBudgetBulanIni > 0 ? (Number(data.sisa_uang) / totalBudgetBulanIni) * 100 : 0;
  const isKopiOverLimit = Number(data.kopi_bulan_ini) > Number(data.limit_kopi);
  
  const investmentData = generateInvestmentChart();
  const targetPensiun20Thn = investmentData.find((d) => d.tahun === '20 Thn');
  const isWaActive = data.whatsapp_number && data.whatsapp_number.length > 5;

  // =========================================================================
  // RENDER LAYAR: DASHBOARD UTAMA
  // =========================================================================
  return (
    <main className="min-h-screen bg-slate-950 text-slate-200 p-4 sm:p-5 max-w-md mx-auto relative pb-24 font-sans selection:bg-blue-500/30 selection:text-white">
      
      {/* --------------------------------------------------------------------- */}
      {/* SMART ALARM PEMBOROSAN */}
      {/* --------------------------------------------------------------------- */}
      {data.alarm_pemborosan ? (
        <div className="mb-6 bg-red-500/10 border border-red-500/50 backdrop-blur-md text-red-200 p-4 rounded-2xl text-[10px] font-black text-center shadow-[0_0_20px_rgba(220,38,38,0.2)] animate-pulse uppercase tracking-widest">
          {data.alarm_pemborosan}
        </div>
      ) : null}

      {/* --------------------------------------------------------------------- */}
      {/* SYSTEM HEADER SECTION */}
      {/* --------------------------------------------------------------------- */}
      <div className="flex justify-between items-center mb-6 mt-2">
        <div>
            <h1 className="text-2xl font-black text-transparent bg-clip-text bg-gradient-to-r from-blue-400 via-indigo-400 to-purple-400 tracking-wider">
                GDB
            </h1>
            <p className="text-[9px] text-slate-500 uppercase font-black tracking-widest mt-0.5">
                Keluarga {data.user_name}
            </p>
        </div>
        
        <div className="flex items-center gap-2">
          
          {/* Lencana Indikator WhatsApp */}
          {isWaActive ? (
              <div className="bg-emerald-500/20 text-emerald-400 border border-emerald-500/50 px-2 py-1.5 rounded-lg text-[8px] font-black tracking-widest uppercase shadow-sm flex items-center gap-1" title={`WA Aktif: ${data.whatsapp_number}`}>
                  <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-pulse"></span>
                  WA ON
              </div>
          ) : null}
          
          <select 
            value={cycleOffset} 
            onChange={e => setCycleOffset(Number(e.target.value))} 
            className="bg-slate-900 text-slate-300 text-[10px] font-black uppercase tracking-wider p-2.5 rounded-xl border border-slate-700/50 outline-none focus:border-indigo-500 transition-colors cursor-pointer shadow-sm"
          >
            <option value={0}>Bulan Aktif</option>
            <option value={1}>1 Bln Lalu</option>
            <option value={2}>2 Bln Lalu</option>
          </select>
          
          <button 
            onClick={handleExport} 
            title="Download Laporan Excel" 
            className="bg-slate-800 hover:bg-slate-700 border border-slate-700 text-emerald-400 px-3 py-2.5 rounded-xl text-[12px] transition-all shadow-sm flex items-center justify-center"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
            </svg>
          </button>

          <button 
            onClick={handleLogout} 
            title="Keluar dari Sistem" 
            className="bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 px-3 py-2.5 rounded-xl text-[10px] font-black transition-all shadow-sm uppercase tracking-wider"
          >
            EXIT
          </button>
          
        </div>
      </div>

      {/* --------------------------------------------------------------------- */}
      {/* DASHBOARD KEUANGAN UTAMA (SALDO AMAN) */}
      {/* --------------------------------------------------------------------- */}
      <div className={`bg-gradient-to-br from-slate-900 to-slate-800 rounded-[2rem] p-6 border ${persentaseBudget < 15 ? 'border-red-500/50 shadow-[0_10px_30px_rgba(220,38,38,0.15)]' : 'border-slate-700/50 shadow-[0_10px_30px_rgba(0,0,0,0.3)]'} mb-6 relative overflow-hidden transition-all duration-500`}>
        
        {cycleOffset === 0 ? (
            <div className="absolute top-0 right-0 bg-slate-950/80 backdrop-blur-md px-4 py-2 rounded-bl-2xl text-[9px] font-black tracking-widest border-l border-b border-slate-700/50 shadow-md">
                <span className={data.mom_status === 'naik' ? 'text-red-400' : 'text-emerald-400'}>
                    {data.mom_status === 'naik' ? '📈 TREN BOROS' : '📉 TREN HEMAT'} {Number(data.mom_percent).toFixed(1)}%
                </span>
            </div>
        ) : null}
        
        <div className="flex justify-between items-start mb-6 mt-4">
          <div>
              <p className="text-slate-500 text-[10px] uppercase font-black tracking-[0.2em] mb-1">
                  Saldo Aman
              </p>
              <h2 className={`text-4xl font-black tracking-tighter ${persentaseBudget < 15 ? 'text-red-400' : 'text-white'}`}>
                  Rp {Number(data.sisa_uang).toLocaleString('id-ID')}
              </h2>
          </div>
          
          <button 
            onClick={() => setEditMode(!editMode)} 
            className="bg-slate-800 hover:bg-slate-700 border border-slate-600/50 p-2.5 rounded-xl transition-all shadow-md text-slate-400 hover:text-white"
          >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
          </button>
        </div>
        
        {editMode ? (
          <div className="space-y-4 mb-6 bg-slate-950/50 p-5 rounded-2xl border border-slate-700/50 shadow-inner backdrop-blur-sm">
            <p className="text-[10px] font-black text-indigo-400 uppercase tracking-widest">
                Parameter Sistem
            </p>
            
            <div className="relative">
                <label className="text-[8px] text-slate-500 absolute top-2 left-3 font-black uppercase tracking-wider">Gaji Pokok Keluarga</label>
                <input 
                    type="number" 
                    value={newBudget} 
                    onChange={e => setNewBudget(e.target.value)} 
                    className="w-full bg-slate-900/80 p-3 pt-6 rounded-xl text-sm font-bold text-white outline-none border border-slate-700 focus:border-indigo-500 transition-colors" 
                />
            </div>
            
            <div className="relative">
                <label className="text-[8px] text-slate-500 absolute top-2 left-3 font-black uppercase tracking-wider">Limit Kopi Harian</label>
                <input 
                    type="number" 
                    value={newLimitKopi} 
                    onChange={e => setNewLimitKopi(e.target.value)} 
                    className="w-full bg-slate-900/80 p-3 pt-6 rounded-xl text-sm font-bold text-white outline-none border border-slate-700 focus:border-amber-500 transition-colors" 
                />
            </div>
            
            <div className="relative">
                <label className="text-[8px] text-slate-500 absolute top-2 left-3 font-black uppercase tracking-wider">Target Dana Pensiun</label>
                <input 
                    type="number" 
                    value={newTargetPensiun} 
                    onChange={e => setNewTargetPensiun(e.target.value)} 
                    className="w-full bg-slate-900/80 p-3 pt-6 rounded-xl text-sm font-bold text-white outline-none border border-slate-700 focus:border-emerald-500 transition-colors" 
                />
            </div>

            <div className="mt-4 pt-4 border-t border-slate-800">
                <p className="text-[10px] font-black text-green-400 uppercase tracking-widest mb-3">
                    Integrasi WhatsApp Bot
                </p>
                <div className="relative mb-3">
                    <label className="text-[8px] text-slate-500 absolute top-2 left-3 font-black uppercase tracking-wider">Nomor WA (Bisa multi pisah koma)</label>
                    <input 
                        type="text" 
                        value={newWaNumber} 
                        onChange={e => setNewWaNumber(e.target.value)} 
                        placeholder="Contoh: 08123456789,0898765432"
                        className="w-full bg-slate-900/80 p-3 pt-6 rounded-xl text-sm font-bold text-white outline-none border border-slate-700 focus:border-green-500 transition-colors" 
                    />
                </div>
                <button 
                    onClick={handleTestWA}
                    className="w-full bg-slate-800 hover:bg-slate-700 text-green-400 border border-green-500/30 p-2.5 rounded-xl text-[10px] font-black tracking-widest transition-all uppercase"
                >
                    💬 Test Ping Pesan WhatsApp
                </button>
            </div>
            
            <button 
                onClick={() => { 
                    apiCall('/budget', { 
                        budget: newBudget, 
                        limit_kopi: newLimitKopi, 
                        target_pensiun: newTargetPensiun,
                        whatsapp_number: newWaNumber
                    }); 
                    setEditMode(false); 
                }} 
                className="w-full bg-indigo-600 hover:bg-indigo-500 text-white p-3.5 rounded-xl text-xs font-black tracking-widest shadow-lg mt-4 transition-all uppercase"
            >
                Simpan Konfigurasi Master
            </button>
          </div>
        ) : null}
        
        {/* Progress Bar Dynamic */}
        <div className="w-full bg-slate-950/50 h-3 rounded-full mb-6 overflow-hidden shadow-inner border border-slate-800">
            <div 
                className={`h-full rounded-full transition-all duration-1000 ease-out relative ${persentaseBudget < 15 ? 'bg-gradient-to-r from-red-600 to-red-400' : 'bg-gradient-to-r from-blue-600 to-indigo-400 shadow-[0_0_15px_rgba(99,102,241,0.5)]'}`} 
                style={{ width: `${Math.max(0, Math.min(100, 100 - persentaseBudget))}%` }}
            >
                <div className="absolute top-0 right-0 bottom-0 left-0 bg-gradient-to-b from-white/20 to-transparent"></div>
            </div>
        </div>
        
        <div className="grid grid-cols-2 gap-4 border-t border-slate-700/50 pt-5 text-[10px] font-black uppercase tracking-wider">
          <div className="bg-slate-950/30 p-3.5 rounded-2xl border border-slate-800/80">
              <p className="text-slate-500 mb-1">Batas Harian</p>
              <p className="text-indigo-300 text-sm">Rp {Number(data.batas_harian).toLocaleString('id-ID')}</p>
          </div>
          <div className="bg-slate-950/30 p-3.5 rounded-2xl border border-slate-800/80">
              <p className="text-slate-500 mb-1">Total Terpakai</p>
              <p className="text-orange-400 text-sm">Rp {Number(data.total_pengeluaran).toLocaleString('id-ID')}</p>
          </div>
        </div>
      </div>

      {/* --------------------------------------------------------------------- */}
      {/* TRACKER LIMIT KOPI */}
      {/* --------------------------------------------------------------------- */}
      <div className={`p-5 rounded-[2rem] mb-6 border flex items-center gap-5 shadow-lg backdrop-blur-md transition-colors duration-300 ${isKopiOverLimit ? 'bg-red-950/40 border-red-500/30' : 'bg-amber-950/20 border-amber-500/20'}`}>
        <div className="text-4xl filter drop-shadow-md bg-white/5 p-3 rounded-2xl border border-white/5">
            ☕
        </div>
        <div className="flex-1">
          <div className="flex justify-between items-end text-[10px] font-black mb-2 uppercase tracking-widest">
              <p className={isKopiOverLimit ? 'text-red-400' : 'text-amber-500'}>
                  Limit Beli Kopi
              </p>
              <p className="text-slate-300 text-xs">
                  Rp {Number(data.kopi_bulan_ini).toLocaleString('id-ID')} 
                  <span className="text-slate-600 text-[9px]"> / Rp {Number(data.limit_kopi).toLocaleString('id-ID')}</span>
              </p>
          </div>
          
          <div className="w-full bg-slate-950/50 h-2.5 rounded-full overflow-hidden shadow-inner border border-slate-800">
              <div 
                  className={`h-full transition-all duration-1000 ${isKopiOverLimit ? 'bg-gradient-to-r from-red-600 to-red-400' : 'bg-gradient-to-r from-amber-600 to-yellow-400'}`} 
                  style={{ width: `${Math.min(100, (Number(data.kopi_bulan_ini) / Number(data.limit_kopi)) * 100)}%` }}
              ></div>
          </div>
          
          {isKopiOverLimit ? (
              <p className="text-[9px] text-red-400 font-bold mt-2 italic tracking-wide">
                  Batas jajan kopi untuk keluarga telah terlampaui!
              </p>
          ) : null}
        </div>
      </div>

      {/* --------------------------------------------------------------------- */}
      {/* LINE CHART PREDIKSI BUDGET */}
      {/* --------------------------------------------------------------------- */}
      <div className="bg-slate-900 rounded-[2rem] p-6 border border-slate-800 mb-6 shadow-xl relative">
        <h3 className="text-[10px] font-black text-slate-500 mb-5 text-center uppercase tracking-widest flex items-center justify-center gap-2">
            <span>📉</span> Prediksi Sisa Dana Berjalan
        </h3>
        
        {data.recommendation ? (
            <div className={`mb-6 p-4 rounded-2xl text-[10px] font-bold border leading-relaxed tracking-wide shadow-inner ${data.rec_status === 'danger' ? 'bg-red-500/10 border-red-500/30 text-red-300' : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'}`}>
                <span className="text-base mr-2">💡</span>
                <span className="opacity-90">{data.recommendation}</span>
            </div>
        ) : null}
        
        <div className="h-64 mt-2">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data.chart_trend} margin={{ left: -20, right: 10 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
              
              <XAxis 
                dataKey="tanggal" 
                fontSize={10} 
                stroke="#64748b" 
                tickMargin={12} 
                axisLine={false} 
                tickLine={false} 
              />
              
              <YAxis 
                fontSize={10} 
                stroke="#64748b" 
                tickFormatter={v => `Rp${v/1000}k`} 
                axisLine={false} 
                tickLine={false} 
              />
              
              <LineTooltip 
                contentStyle={{ 
                    backgroundColor: '#0f172a', 
                    border: '1px solid #334155', 
                    borderRadius: '16px', 
                    fontSize: '11px', 
                    fontWeight: 'bold', 
                    padding: '12px' 
                }} 
              />
              
              <Line 
                type="monotone" 
                dataKey="ideal" 
                name="Garis Ideal" 
                stroke="#10b981" 
                strokeDasharray="5 5" 
                dot={false} 
                strokeWidth={2} 
                opacity={0.7} 
              />
              
              <Line 
                type="stepAfter" 
                dataKey="aktual" 
                name="Sisa Aktual" 
                stroke="#6366f1" 
                strokeWidth={4} 
                dot={{ r: 4, fill: '#6366f1', strokeWidth: 2, stroke: '#0f172a' }} 
                activeDot={{ r: 8, strokeWidth: 0 }} 
              />
              
              <Line 
                type="monotone" 
                dataKey="prediksi" 
                name="Prediksi Tren" 
                stroke="#f59e0b" 
                strokeDasharray="3 3" 
                dot={false} 
                strokeWidth={2} 
                opacity={0.8} 
              />
              
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* --------------------------------------------------------------------- */}
      {/* KALKULATOR PENSIUN DINI */}
      {/* --------------------------------------------------------------------- */}
      <div className="bg-gradient-to-br from-indigo-950 via-slate-900 to-slate-900 rounded-[2rem] p-6 border border-indigo-500/20 mb-6 shadow-2xl relative overflow-hidden">
         <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none"></div>
         
         <div className="flex items-center gap-4 mb-6 relative z-10">
             <div className="bg-indigo-500/20 p-3.5 rounded-2xl text-2xl border border-indigo-500/30 backdrop-blur-md">
                 💸
             </div>
             <div>
                 <h3 className="text-xs font-black text-indigo-300 uppercase tracking-widest">
                     Simulasi Investasi Dini
                 </h3>
                 <p className="text-[10px] text-slate-400 mt-1 font-medium tracking-wide">
                     Proyeksi kekayaan dari Sisa Budget yang diinvestasikan.
                 </p>
             </div>
         </div>
         
         {Number(data.sisa_uang) > 0 ? (
             <div className="relative z-10">
                 <div className="flex justify-between items-center bg-slate-950/60 p-5 rounded-2xl border border-indigo-500/20 mb-6 backdrop-blur-sm">
                    <div>
                        <p className="text-[9px] text-slate-500 font-black uppercase tracking-widest mb-1.5">
                            Kemampuan Nabung
                        </p>
                        <p className="text-xl font-black text-emerald-400">
                            Rp {Number(data.sisa_uang).toLocaleString('id-ID')} 
                            <span className="text-[10px] text-slate-500 font-bold"> / bln</span>
                        </p>
                    </div>
                    
                    <div className="text-right border-l border-slate-700/50 pl-5">
                        <p className="text-[9px] text-slate-500 font-black uppercase tracking-widest mb-1.5">
                            Target Return
                        </p>
                        <div className="flex items-center justify-end gap-3 mt-1">
                            <input 
                                type="range" 
                                min="3" 
                                max="20" 
                                value={invRate} 
                                onChange={(e) => setInvRate(Number(e.target.value))} 
                                className="w-20 accent-indigo-500 cursor-pointer" 
                            />
                            <p className="text-lg font-black text-indigo-400 w-12 text-right">
                                {invRate}%
                            </p>
                        </div>
                    </div>
                 </div>
                 
                 <div className="h-64 mb-6">
                    <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={investmentData} margin={{ left: -20, right: 0 }}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                            
                            <XAxis 
                                dataKey="tahun" 
                                fontSize={10} 
                                stroke="#64748b" 
                                tickMargin={12} 
                                axisLine={false} 
                                tickLine={false} 
                            />
                            
                            <YAxis 
                                fontSize={10} 
                                stroke="#64748b" 
                                tickFormatter={v => `Rp${(v / 1000000).toFixed(0)}M`} 
                                axisLine={false} 
                                tickLine={false} 
                            />
                            
                            <LineTooltip 
                                formatter={(val: any, name: any) => [
                                    `Rp ${Number(val).toLocaleString('id-ID')}`, 
                                    name === 'modal' ? 'Total Modal Disetor' : 'Pertumbuhan Bunga'
                                ]} 
                                contentStyle={{ 
                                    backgroundColor: '#0f172a', 
                                    border: '1px solid #4f46e5', 
                                    borderRadius: '16px', 
                                    fontSize: '11px', 
                                    fontWeight: 'bold', 
                                    padding: '12px' 
                                }} 
                            />
                            
                            <Legend 
                                wrapperStyle={{ 
                                    fontSize: '10px', 
                                    paddingTop: '15px', 
                                    fontWeight: 'bold', 
                                    color: '#94a3b8' 
                                }} 
                            />
                            
                            <Bar 
                                dataKey="modal" 
                                stackId="a" 
                                fill="#3b82f6" 
                                name="Modal Pokok" 
                                radius={[0, 0, 4, 4]} 
                            />
                            
                            <Bar 
                                dataKey="bunga" 
                                stackId="a" 
                                fill="#10b981" 
                                name="Pertumbuhan Bunga" 
                                radius={[4, 4, 0, 0]} 
                            />
                        </BarChart>
                    </ResponsiveContainer>
                 </div>
                 
                 {targetPensiun20Thn ? (
                     <div className="bg-indigo-500/10 border border-indigo-500/30 p-5 rounded-2xl text-center shadow-inner relative overflow-hidden backdrop-blur-sm">
                         <div className="absolute top-0 left-0 w-1.5 h-full bg-gradient-to-b from-indigo-400 to-purple-500"></div>
                         <p className="text-[11px] leading-relaxed text-indigo-200/90 font-medium">
                             Jika konsisten investasi <b className="text-emerald-400 font-black">Rp {Number(data.sisa_uang).toLocaleString('id-ID')}</b> setiap bulan dengan return <b className="text-white bg-indigo-900/50 px-1.5 py-0.5 rounded">{invRate}%</b>, total aset 20 Tahun:
                         </p>
                         <p className="text-3xl font-black text-transparent bg-clip-text bg-gradient-to-r from-indigo-300 to-purple-300 mt-3 tracking-tighter">
                             Rp {Number(targetPensiun20Thn.total).toLocaleString('id-ID')}
                         </p>
                     </div>
                 ) : null}
             </div>
         ) : (
             <div className="text-center p-8 bg-slate-950/40 rounded-2xl border border-slate-800/50 flex flex-col items-center relative z-10">
                 <div className="w-16 h-16 bg-slate-800 rounded-full flex items-center justify-center text-3xl mb-4 border border-slate-700">💸</div>
                 <p className="text-[11px] text-slate-400 font-bold leading-relaxed max-w-[80%] uppercase tracking-wider">
                     Sisa budget bulan ini sudah habis atau minus. <br/><br/>
                     <span className="text-slate-500 text-[10px] font-normal normal-case tracking-normal">
                         Tekan pengeluaran bulan depan untuk simulasi masa depan!
                     </span>
                 </p>
             </div>
         )}
      </div>

      {/* --------------------------------------------------------------------- */}
      {/* FORM PENCATATAN TRANSAKSI */}
      {/* --------------------------------------------------------------------- */}
      <div className="bg-gradient-to-br from-slate-900 to-slate-950 rounded-[2.5rem] p-6 border border-slate-800 mb-6 relative shadow-[0_20px_50px_rgba(0,0,0,0.5)] overflow-hidden">
        
        <button 
            onClick={() => handleBrewCoffee()} 
            className="absolute top-0 right-0 bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-400 hover:to-orange-500 px-6 py-3 rounded-bl-[2rem] text-[9px] font-black uppercase tracking-widest transition-all shadow-[0_5px_20px_rgba(245,158,11,0.3)] hover:shadow-[0_5px_25px_rgba(245,158,11,0.5)] text-white z-10"
        >
            ☕ SEDUH SENDIRI (SAVE 13K)
        </button>
        
        <div className="flex bg-slate-950 p-1.5 rounded-2xl mb-6 mt-10 border border-slate-800/80 shadow-inner">
          <button 
            onClick={() => setForm({...form, user: 'Maulana'})} 
            className={`flex-1 py-3.5 text-[10px] font-black uppercase tracking-widest rounded-xl transition-all duration-300 ${form.user === 'Maulana' ? 'bg-gradient-to-r from-blue-600 to-indigo-600 shadow-[0_5px_15px_rgba(79,70,229,0.4)] text-white' : 'text-slate-500 hover:text-slate-300'}`}
          >
              👨 {data.user_name}
          </button>
          <button 
            onClick={() => setForm({...form, user: 'Istri'})} 
            className={`flex-1 py-3.5 text-[10px] font-black uppercase tracking-widest rounded-xl transition-all duration-300 ${form.user === 'Istri' ? 'bg-gradient-to-r from-pink-600 to-rose-600 shadow-[0_5px_15px_rgba(225,29,72,0.4)] text-white' : 'text-slate-500 hover:text-slate-300'}`}
          >
              👩 Istri {data.user_name}
          </button>
        </div>
        
        <div className="relative mb-5 group">
            <div className="absolute inset-y-0 left-0 pl-6 flex items-center pointer-events-none">
                <span className="text-slate-500 font-black text-xl group-focus-within:text-blue-500 transition-colors">Rp</span>
            </div>
            <input 
                type="number" 
                value={form.jumlah} 
                onChange={e => setForm({...form, jumlah: e.target.value})} 
                placeholder="0" 
                className="w-full bg-slate-950/80 pl-16 pr-6 py-6 rounded-[1.5rem] text-3xl font-black text-white outline-none border border-slate-800 focus:border-blue-500 transition-all shadow-inner placeholder-slate-700" 
            />
        </div>
        
        <div className="flex gap-3 mb-6">
          <input 
            type="text" 
            value={form.catatan} 
            onChange={e => setForm({...form, catatan: e.target.value})} 
            placeholder="Catatan Transaksi..." 
            className="flex-1 bg-slate-950/80 p-4 rounded-2xl text-xs font-bold text-white outline-none border border-slate-800 focus:border-blue-500 transition-colors shadow-inner placeholder-slate-600" 
          />
          <select 
            value={form.sumber} 
            onChange={e => setForm({...form, sumber: e.target.value})} 
            className="bg-slate-950/80 p-4 rounded-2xl text-[10px] font-black outline-none uppercase tracking-widest text-slate-300 cursor-pointer border border-slate-800 focus:border-blue-500 appearance-none text-center min-w-[100px]"
          >
              <option value="tunai">💵 TUNAI</option>
              <option value="gopay">📱 GOPAY</option>
              <option value="rekening">💳 BANK</option>
          </select>
        </div>
        
        <div className="grid grid-cols-3 gap-3 mb-3">
          <button 
            onClick={() => handleSpend('makan')} 
            className="bg-slate-800/50 hover:bg-blue-600/20 p-4 rounded-2xl font-black text-blue-400 text-[10px] uppercase tracking-widest transition-all active:scale-95 border border-slate-700/50 hover:border-blue-500/50 flex flex-col items-center justify-center gap-2"
          >
              <span className="text-xl">🍕</span>
              <span>Makan</span>
          </button>
          
          <button 
            onClick={() => handleSpend('kopi')} 
            className="bg-slate-800/50 hover:bg-amber-600/20 p-4 rounded-2xl font-black text-amber-500 text-[10px] uppercase tracking-widest transition-all active:scale-95 border border-slate-700/50 hover:border-amber-500/50 flex flex-col items-center justify-center gap-2"
          >
              <span className="text-xl">☕</span>
              <span>Kopi</span>
          </button>
          
          <button 
            onClick={() => handleSpend('bensin')} 
            className="bg-slate-800/50 hover:bg-orange-600/20 p-4 rounded-2xl font-black text-orange-400 text-[10px] uppercase tracking-widest transition-all active:scale-95 border border-slate-700/50 hover:border-orange-500/50 flex flex-col items-center justify-center gap-2"
          >
              <span className="text-xl">⛽</span>
              <span>Bensin</span>
          </button>
        </div>
        
        <div className="grid grid-cols-2 gap-3 mb-5">
          <button 
            onClick={() => handleSpend('makan', true)} 
            className="bg-emerald-500/10 hover:bg-emerald-500/20 p-4 rounded-2xl font-black text-emerald-400 text-[10px] uppercase tracking-widest transition-all active:scale-95 border border-emerald-500/30 shadow-[0_0_15px_rgba(16,185,129,0.1)] flex items-center justify-center gap-2"
          >
              <span className="text-lg">🍱</span> Tabungan Bekal
          </button>
          
          <button 
            onClick={() => handleSpend('tagihan')} 
            className="bg-slate-800/50 hover:bg-purple-600/20 p-4 rounded-2xl font-black text-purple-400 text-[10px] uppercase tracking-widest transition-all active:scale-95 border border-slate-700/50 hover:border-purple-500/50 flex items-center justify-center gap-2"
          >
              <span className="text-lg">🧾</span> Tagihan Lain
          </button>
        </div>
        
        <button 
            onClick={() => handleSpend('pemasukan')} 
            className="w-full bg-gradient-to-r from-emerald-600/10 to-teal-600/10 hover:from-emerald-600/20 hover:to-teal-600/20 p-4 rounded-2xl font-black text-emerald-400 text-[10px] uppercase tracking-widest transition-all active:scale-95 border border-emerald-500/30 flex items-center justify-center gap-2"
        >
            <span className="text-lg">💰</span> CATAT PEMASUKAN / BONUS EKSTRA
        </button>
      </div>

      {/* --------------------------------------------------------------------- */}
      {/* GRAFIK PIE CHART DISTRIBUSI */}
      {/* --------------------------------------------------------------------- */}
      {data.chart_data && data.chart_data.length > 0 ? (
        <div className="h-80 w-full bg-slate-900 rounded-[2rem] p-6 border border-slate-800 mb-6 flex flex-col justify-center shadow-xl relative overflow-hidden">
          <h3 className="text-[10px] font-black text-slate-500 mb-2 text-center uppercase tracking-widest absolute top-6 left-0 w-full z-10">
              Grafik Distribusi Dana
          </h3>
          
          <div className="mt-8 w-full h-full pb-2">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart margin={{ top: 25, right: 10, bottom: 20, left: 10 }}>
                  <Pie 
                    data={data.chart_data.map((i:any) => ({...i, value: Number(i.value)}))} 
                    cx="50%" 
                    cy="50%" 
                    innerRadius={55} 
                    outerRadius={80} 
                    paddingAngle={3} 
                    dataKey="value" 
                    stroke="rgba(0,0,0,0.2)" 
                    strokeWidth={2}
                  >
                    {data.chart_data.map((e:any, idx:number) => (
                        <Cell key={`cell-${idx}`} fill={COLORS[idx % COLORS.length]} />
                    ))}
                  </Pie>
                  
                  <PieTooltip 
                    formatter={(val:any) => `Rp ${Number(val).toLocaleString('id-ID')}`} 
                    contentStyle={{ 
                        backgroundColor: '#0f172a', 
                        border: '1px solid #334155', 
                        borderRadius: '16px', 
                        fontSize: '12px', 
                        fontWeight: 'bold', 
                        padding: '10px 15px' 
                    }} 
                    itemStyle={{ color: '#f8fafc' }} 
                  />
                  
                  <Legend 
                    verticalAlign="bottom" 
                    height={30} 
                    iconType="circle" 
                    wrapperStyle={{ 
                        fontSize: '11px', 
                        color: '#94a3b8', 
                        fontWeight: 'bold'
                    }} 
                  />
                </PieChart>
              </ResponsiveContainer>
          </div>
        </div>
      ) : null}

      {/* --------------------------------------------------------------------- */}
      {/* TARGET IMPIAN BERSAMA (GOALS) */}
      {/* --------------------------------------------------------------------- */}
      <div className="bg-gradient-to-b from-indigo-900/10 to-transparent border border-indigo-500/20 p-6 rounded-[2rem] mb-6 shadow-xl relative">
        <div className="flex justify-between items-center mb-6">
            <h3 className="text-[10px] font-black text-indigo-400 uppercase tracking-widest flex items-center gap-2">
                <span className="text-lg">🎯</span> Goals
            </h3>
            <button 
                onClick={() => setShowModalGoal(true)} 
                className="bg-indigo-600 hover:bg-indigo-500 text-white text-[9px] font-black px-4 py-2 rounded-xl shadow-md transition-all tracking-widest uppercase hover:scale-105"
            >
                + Buat Target
            </button>
        </div>
        
        {showModalGoal ? (
            <div className="bg-slate-900/90 backdrop-blur-sm p-5 rounded-2xl mb-6 border border-indigo-500/50 shadow-inner">
                <input 
                    type="text" 
                    placeholder="Nama Target (Contoh: DP Rumah)" 
                    value={goalForm.nama_target} 
                    onChange={e => setGoalForm({...goalForm, nama_target: e.target.value})} 
                    className="w-full p-4 bg-slate-950/80 rounded-xl text-xs font-bold mb-3 outline-none border border-slate-800 focus:border-indigo-500 transition-colors placeholder-slate-600 text-white" 
                />
                
                <div className="relative mb-4 group">
                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                        <span className="text-slate-500 font-bold text-xs group-focus-within:text-indigo-500 transition-colors">Rp</span>
                    </div>
                    <input 
                        type="number" 
                        placeholder="0" 
                        value={goalForm.target_dana} 
                        onChange={e => setGoalForm({...goalForm, target_dana: e.target.value})} 
                        className="w-full p-4 pl-10 bg-slate-950/80 rounded-xl text-xs font-bold outline-none border border-slate-800 focus:border-indigo-500 transition-colors placeholder-slate-600 text-white" 
                    />
                </div>
                
                <button 
                    onClick={async () => { 
                        if (!goalForm.nama_target || !goalForm.target_dana) return alert("Lengkapi data!"); 
                        await apiCall('/goals', goalForm); 
                        setShowModalGoal(false); 
                    }} 
                    className="w-full bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-500 hover:to-blue-500 py-3.5 rounded-xl font-black text-[10px] uppercase tracking-widest shadow-[0_5px_15px_rgba(79,70,229,0.4)] transition-colors text-white"
                >
                    Simpan Target Ke Sistem
                </button>
            </div>
        ) : null}
        
        <div className="space-y-4">
          {data.goals && data.goals.length > 0 ? (
              data.goals.map((g: any) => (
                <div key={g.id} className="bg-slate-900/60 p-5 rounded-2xl border border-slate-800 relative overflow-hidden group hover:border-indigo-500/40 transition-all duration-300">
                  
                  {g.is_achieved ? (
                      <div className="absolute top-0 right-0 bg-emerald-500 text-white text-[9px] font-black px-4 py-1.5 rounded-bl-xl shadow-md z-10 tracking-widest">
                          TERCAPAI 🎉
                      </div>
                  ) : null}
                  
                  <div className="flex justify-between items-start text-[11px] font-black mb-4 uppercase tracking-tighter">
                      <span className="text-white text-xs">{g.nama_target}</span>
                      <span className="text-indigo-300 bg-indigo-500/10 px-2.5 py-1 rounded-lg border border-indigo-500/20">
                          Rp {Number(g.terkumpul).toLocaleString('id-ID')} / Rp {Number(g.target_dana).toLocaleString('id-ID')}
                      </span>
                  </div>
                  
                  <div className="w-full bg-slate-950/80 h-3 rounded-full overflow-hidden shadow-inner border border-slate-800 mb-4">
                      <div 
                        className="h-full bg-gradient-to-r from-indigo-500 to-purple-400 shadow-[0_0_10px_rgba(99,102,241,0.6)] transition-all duration-1000 relative" 
                        style={{ width: `${Math.min(100, (Number(g.terkumpul) / Number(g.target_dana)) * 100)}%` }}
                      >
                          <div className="absolute top-0 right-0 bottom-0 left-0 bg-gradient-to-b from-white/20 to-transparent"></div>
                      </div>
                  </div>
                  
                  {!g.is_achieved ? (
                      <div className="flex justify-end mt-2">
                          <button 
                            onClick={() => handleTopupGoal(g.id, g.nama_target)} 
                            className="text-[9px] font-black text-indigo-400 bg-indigo-500/10 hover:bg-indigo-600 hover:text-white px-5 py-2.5 rounded-xl border border-indigo-500/30 transition-all tracking-widest uppercase"
                          >
                              Tambah Dana
                          </button>
                      </div>
                  ) : null}
                  
                </div>
              ))
          ) : (
              <div className="text-center p-8 bg-slate-900/30 border border-dashed border-indigo-500/20 rounded-2xl">
                  <p className="text-[10px] text-indigo-400/50 font-black uppercase tracking-widest">Sistem belum memiliki catatan target.</p>
              </div>
          )}
        </div>
      </div>

      {/* --------------------------------------------------------------------- */}
      {/* STATUS KEUANGAN DARURAT & BEKAL & TAGIHAN */}
      {/* --------------------------------------------------------------------- */}
      <div className="grid grid-cols-1 gap-4 mb-8">
        
        <div className="bg-gradient-to-r from-slate-900 to-slate-800 border border-blue-500/20 p-6 rounded-[2rem] flex justify-between items-center shadow-xl hover:border-blue-500/40 transition-colors relative overflow-hidden">
           <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/5 rounded-full blur-2xl pointer-events-none"></div>
           
           <div className="flex-1 relative z-10">
             <p className="text-[10px] text-blue-400 font-black uppercase tracking-widest mb-2 flex items-center gap-2">
                 <span className="text-base">🛡️</span> Saldo Dana Darurat
             </p>
             <p className="text-3xl font-black text-white tracking-tighter">
                 Rp {Number(data.emergency.terkumpul).toLocaleString('id-ID')}
             </p>
           </div>
           
           <button 
                onClick={handleTopupDarurat} 
                className="bg-blue-500/10 hover:bg-blue-600 text-blue-400 hover:text-white text-[10px] font-black uppercase tracking-widest px-4 py-3.5 rounded-xl border border-blue-500/30 transition-all shadow-md relative z-10"
            >
                + Top Up
           </button>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="bg-gradient-to-b from-slate-900 to-slate-800 border border-emerald-500/20 p-5 rounded-[2rem] shadow-xl hover:border-emerald-500/40 transition-colors relative overflow-hidden">
            <div className="absolute -top-4 -right-4 w-20 h-20 bg-emerald-500/5 rounded-full blur-xl pointer-events-none"></div>
            <p className="text-[10px] text-emerald-400 font-black uppercase tracking-widest mb-3 flex items-center gap-2 relative z-10">
                <span className="text-base">🍱</span> Bekal Tersimpan
            </p>
            <p className="text-xl font-black text-white tracking-tighter relative z-10">
                Rp {Number(data.total_tabungan).toLocaleString('id-ID')}
            </p>
          </div>
          
          <div className="bg-gradient-to-b from-slate-900 to-slate-800 border border-purple-500/20 p-5 rounded-[2rem] flex flex-col justify-between items-start shadow-xl hover:border-purple-500/40 transition-colors relative overflow-hidden">
            <div className="absolute -bottom-4 -right-4 w-20 h-20 bg-purple-500/5 rounded-full blur-xl pointer-events-none"></div>
            <div className="relative z-10">
              <p className="text-[10px] text-purple-400 font-black uppercase tracking-widest mb-3 flex items-center gap-2">
                  <span className="text-base">🧾</span> Tagihan Sistem
              </p>
              <p className="text-xl font-black text-white tracking-tighter">
                  {data.recurrings?.length || 0} 
                  <span className="text-sm font-bold text-slate-500 uppercase tracking-wider"> Antrean</span>
              </p>
            </div>
            <button 
                onClick={() => setShowModalRec(!showModalRec)} 
                className="text-[9px] font-black text-purple-400 hover:text-white bg-purple-500/10 hover:bg-purple-600 px-4 py-2 rounded-xl transition-all mt-4 tracking-widest border border-purple-500/30 uppercase w-full relative z-10"
            >
                Kelola Tagihan
            </button>
          </div>
        </div>
      </div>

      {/* --------------------------------------------------------------------- */}
      {/* MANAJEMEN AUTO-DEBET */}
      {/* --------------------------------------------------------------------- */}
      {showModalRec ? (
        <div className="bg-slate-900/90 backdrop-blur-md p-6 rounded-[2rem] border border-purple-500/30 mb-8 shadow-[0_20px_50px_rgba(147,51,234,0.15)] relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-1.5 bg-gradient-to-r from-purple-500 via-fuchsia-500 to-pink-500"></div>
          
          <h4 className="text-[10px] font-black text-purple-400 mb-5 uppercase tracking-widest">
              Daftar Auto-Debet Aktif
          </h4>
          
          <div className="space-y-3 mb-6 max-h-48 overflow-y-auto pr-2 custom-scrollbar">
            {data.recurrings && data.recurrings.length > 0 ? (
                data.recurrings.map((rec: any) => (
                  <div key={rec.id} className="flex justify-between items-center bg-slate-950/80 p-4 rounded-2xl border border-slate-800 hover:border-purple-500/50 transition-colors">
                    <div>
                      <p className="text-xs font-black text-white uppercase tracking-wider mb-1">
                          {rec.nama_tagihan}
                      </p>
                      <p className="text-[9px] text-purple-300 font-black tracking-widest bg-purple-900/30 inline-block px-2.5 py-1 rounded-md border border-purple-500/20">
                          Rp {Number(rec.jumlah).toLocaleString('id-ID')} 
                          <span className="text-slate-500 font-bold ml-1">| DEBET TGL {rec.tanggal_tagihan}</span>
                      </p>
                    </div>
                    
                    <button 
                        onClick={() => handleDeleteRecurring(rec.id)} 
                        disabled={loading} 
                        className="text-red-400 hover:text-white bg-red-500/10 hover:bg-red-600 px-4 py-2.5 rounded-xl text-[9px] font-black uppercase tracking-widest transition-colors border border-red-500/20"
                    >
                        HAPUS
                    </button>
                  </div>
                ))
            ) : (
                <div className="text-center p-6 bg-slate-950/50 border border-dashed border-purple-500/20 rounded-2xl">
                    <p className="text-[10px] text-slate-500 font-black uppercase tracking-widest">
                        Tidak ada antrean tagihan dalam sistem.
                    </p>
                </div>
            )}
          </div>
          
          <hr className="border-slate-800 mb-6" />
          
          <h4 className="text-[10px] font-black text-purple-400 mb-4 uppercase tracking-widest">
              Daftarkan Tagihan Baru
          </h4>
          
          <div className="space-y-4 bg-slate-950/60 p-5 rounded-2xl border border-slate-800">
              <input 
                type="text" 
                placeholder="Nama Layanan (Misal: PLN, Internet)" 
                value={recForm.nama_tagihan} 
                onChange={e => setRecForm({...recForm, nama_tagihan: e.target.value})} 
                className="w-full p-4 bg-slate-900 rounded-xl text-xs font-bold outline-none border border-slate-800 focus:border-purple-500 transition-colors placeholder-slate-600 text-white" 
              />
              
              <div className="relative group">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                    <span className="text-slate-500 font-bold text-xs group-focus-within:text-purple-500 transition-colors">Rp</span>
                </div>
                <input 
                  type="number" 
                  placeholder="Estimasi Nominal" 
                  value={recForm.jumlah} 
                  onChange={e => setRecForm({...recForm, jumlah: e.target.value})} 
                  className="w-full p-4 pl-10 bg-slate-900 rounded-xl text-xs font-bold outline-none border border-slate-800 focus:border-purple-500 transition-colors placeholder-slate-600 text-white" 
                />
              </div>
              
              <div className="flex gap-3">
                <div className="relative w-1/3 group">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <span className="text-slate-500 font-bold text-[10px] group-focus-within:text-purple-500 transition-colors">TGL</span>
                    </div>
                    <input 
                      type="number" 
                      placeholder="1-31" 
                      value={recForm.tanggal_tagihan} 
                      onChange={e => setRecForm({...recForm, tanggal_tagihan: e.target.value})} 
                      className="w-full p-4 pl-10 bg-slate-900 rounded-xl text-xs font-bold outline-none border border-slate-800 focus:border-purple-500 transition-colors placeholder-slate-600 text-white" 
                    />
                </div>
                
                <select 
                  value={recForm.sumber_dana} 
                  onChange={e => setRecForm({...recForm, sumber_dana: e.target.value})} 
                  className="flex-1 p-4 bg-slate-900 rounded-xl text-[10px] font-black text-slate-300 outline-none border border-slate-800 focus:border-purple-500 transition-colors uppercase tracking-widest cursor-pointer"
                >
                    <option value="rekening">💳 DEBET BANK</option>
                    <option value="gopay">📱 SALDO GOPAY</option>
                </select>
              </div>
              
              <button 
                onClick={handleAddRecurring} 
                disabled={loading} 
                className="w-full bg-gradient-to-r from-purple-600 to-fuchsia-600 hover:from-purple-500 hover:to-fuchsia-500 py-4 mt-2 rounded-xl font-black text-[10px] uppercase tracking-widest shadow-[0_10px_20px_rgba(147,51,234,0.3)] transition-all active:scale-95 text-white"
              >
                  Simpan Konfigurasi Auto-Debet
              </button>
          </div>
        </div>
      ) : null}

      {/* --------------------------------------------------------------------- */}
      {/* LOG RIWAYAT TRANSAKSI */}
      {/* --------------------------------------------------------------------- */}
      <div className="mt-8 mb-10">
          <div className="flex items-center justify-between mb-5">
              <h3 className="text-[11px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
                  <span className="text-lg">🗄️</span> Riwayat
              </h3>
              <span className="bg-slate-800 text-slate-400 text-[9px] font-black tracking-widest uppercase px-3 py-1.5 rounded-lg border border-slate-700">
                  {data.history.length} Record Akhir
              </span>
          </div>
          
          <div className="relative mb-6">
              <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                  <span className="text-slate-500 text-sm">🔍</span>
              </div>
              <input 
                type="text" 
                placeholder="Filter berdasarkan catatan atau kategori..." 
                value={search} 
                onChange={e => setSearch(e.target.value)} 
                className="w-full bg-slate-900/80 pl-11 pr-4 py-4 rounded-2xl text-xs font-bold outline-none border border-slate-700 focus:border-blue-500 shadow-inner transition-colors placeholder-slate-600 text-white" 
              />
          </div>
          
          <div className="space-y-3">
            {data.history.filter((h: any) => h.catatan?.toLowerCase().includes(search.toLowerCase()) || h.kategori.includes(search)).length > 0 ? (
                data.history.filter((h: any) => h.catatan?.toLowerCase().includes(search.toLowerCase()) || h.kategori.includes(search)).map((h: any) => (
                  <div 
                    key={h.id} 
                    className={`p-4 rounded-2xl flex justify-between items-center transition-all hover:scale-[1.01] duration-300 ${h.kategori === 'pemasukan' ? 'bg-emerald-500/10 border border-emerald-500/20 shadow-[0_2px_10px_rgba(16,185,129,0.05)]' : 'bg-slate-900 border border-slate-800 shadow-md'}`}
                  >
                    <div className="flex-1 overflow-hidden">
                      <p className="text-sm font-black capitalize text-slate-200 truncate pr-4 tracking-tight">
                          {h.kategori} 
                          <span className="font-medium text-slate-500 ml-1.5 truncate text-xs">
                              {h.catatan ? `— ${h.catatan}` : ''}
                          </span>
                      </p>
                      
                      <div className="flex items-center gap-2 mt-2">
                          <span className={`text-[8px] font-black uppercase tracking-widest px-2 py-0.5 rounded border ${h.pencatat === 'Maulana' ? 'bg-blue-500/20 text-blue-400 border-blue-500/30' : h.pencatat === 'System' ? 'bg-slate-800 text-slate-400 border-slate-700' : 'bg-pink-500/20 text-pink-400 border-pink-500/30'}`}>
                              {h.pencatat}
                          </span>
                          <span className="text-[9px] font-bold text-slate-500 uppercase tracking-widest flex items-center gap-1">
                              • {new Date(h.created_at).toLocaleDateString('id-ID', {day:'numeric', month:'short', year:'numeric'})}
                          </span>
                      </div>
                    </div>
                    
                    <p className={`text-base font-black whitespace-nowrap pl-3 tracking-tighter ${h.kategori === 'pemasukan' || h.is_bekal ? 'text-emerald-400' : h.kategori === 'tabungan' || h.kategori === 'darurat' ? 'text-blue-400' : 'text-red-400'}`}>
                        {h.kategori === 'pemasukan' || h.is_bekal ? '+' : '-'}Rp {Number(h.jumlah).toLocaleString('id-ID')}
                    </p>
                  </div>
                ))
            ) : (
                <div className="text-center py-12 bg-slate-900/50 rounded-[2rem] border border-dashed border-slate-700">
                    <span className="text-3xl opacity-30 mb-3 block">📭</span>
                    <p className="text-[10px] font-black text-slate-500 tracking-widest uppercase">
                        Pencarian tidak menemukan hasil record.
                    </p>
                </div>
            )}
          </div>
      </div>
    </main>
  );
}