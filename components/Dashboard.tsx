import React, { useEffect, useState } from 'react';
import { User, InspectionRecord } from '../types';
import { supabaseService } from '../services/supabaseService';

interface DashboardProps {
  user: User;
  onStartNew: () => void;
  onLogout: () => void;
  onViewReport: (id: string) => void;
}

const Dashboard: React.FC<DashboardProps> = ({ user, onStartNew, onLogout, onViewReport }) => {
  const [history, setHistory] = useState<InspectionRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchHistory = async () => {
      try {
        const records = await supabaseService.getHistory();
        setHistory(records);
      } catch (error) {
        console.error("Failed to load history", error);
      } finally {
        setIsLoading(false);
      }
    };
    fetchHistory();
  }, []);

  const getStatusStyle = (status: string) => {
    switch (status) {
      case 'Pass': return 'bg-emerald-50 text-emerald-700 border-emerald-100 ring-emerald-500/10';
      case 'Fail': return 'bg-rose-50 text-rose-700 border-rose-100 ring-rose-500/10';
      default: return 'bg-amber-50 text-amber-700 border-amber-100 ring-amber-500/10';
    }
  };

  return (
    <div className="h-full bg-[#FDFBF7] flex flex-col relative overflow-hidden">
      
      {/* Premium Header - Deep Charcoal */}
      <div className="bg-neutral-900 px-8 pt-10 pb-20 relative z-10 rounded-b-[2.5rem] shadow-2xl shadow-neutral-900/10">
         <div className="flex justify-between items-center mb-10">
            <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-white/5 rounded-2xl flex items-center justify-center backdrop-blur-md border border-white/10 shadow-inner">
                    <img 
                      src="https://iili.io/funig1V.png" 
                      alt="Logo" 
                      className="w-9 h-9 object-contain"
                    />
                </div>
                <div>
                    <h1 className="text-white font-bold text-xl leading-none tracking-tight">Auditor Sanji</h1>
                    <p className="text-stone-400 text-xs font-medium tracking-wide mt-1 uppercase">Pro Edition</p>
                </div>
            </div>
            <button 
                onClick={onLogout}
                aria-label="Log out"
                className="text-stone-400 hover:text-white text-xs font-bold tracking-widest uppercase bg-white/5 hover:bg-white/10 px-4 py-2 rounded-xl transition-all border border-transparent hover:border-white/10"
            >
                Log Out
            </button>
         </div>
         
         <div className="mb-4">
            <h2 className="text-2xl font-light text-stone-400">Welcome back,</h2>
            <p className="text-4xl font-bold text-white tracking-tight mt-1">{user.name}</p>
         </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 px-6 -mt-10 relative z-20 pb-8 overflow-y-auto">
        
        {/* Hero Card */}
        <button 
            onClick={onStartNew}
            className="w-full bg-white rounded-[2rem] p-8 shadow-[0_20px_40px_-10px_rgba(0,0,0,0.06)] border border-stone-100 mb-10 group transition-all hover:translate-y-[-4px] hover:shadow-[0_25px_50px_-10px_rgba(0,0,0,0.08)] relative overflow-hidden flex items-center justify-between gap-4 text-left"
        >
            <div className="absolute right-0 top-0 w-32 h-32 bg-rose-50 rounded-bl-full -mr-10 -mt-10 opacity-50 transition-transform group-hover:scale-110 pointer-events-none"></div>
            
            <div className="relative z-10 flex-1 pr-2">
                <h3 className="text-2xl font-bold text-neutral-900 mb-2 tracking-tight">New Inspection</h3>
                <p className="text-stone-500 text-sm font-medium">Start an AI-guided compliance check.</p>
            </div>

            <div className="w-12 h-12 rounded-full border border-stone-100 bg-stone-50 flex items-center justify-center text-stone-400 group-hover:bg-neutral-900 group-hover:text-white transition-all flex-shrink-0 relative z-10">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" /></svg>
            </div>
        </button>

        {/* Recent History */}
        <div className="flex items-center justify-between mb-5 px-2">
            <h3 className="text-xs font-bold text-stone-400 uppercase tracking-widest">Recent Reports</h3>
        </div>
        
        {isLoading ? (
          <div className="space-y-4" aria-busy="true" aria-label="Loading reports">
            {[0, 1, 2].map((i) => (
              <div key={i} className="bg-white p-5 rounded-[1.5rem] border border-stone-100 shadow-sm flex items-center justify-between animate-pulse">
                <div className="flex items-center gap-4">
                  <div className="w-2 h-12 rounded-full bg-stone-200"></div>
                  <div className="space-y-2">
                    <div className="h-4 w-32 bg-stone-200 rounded"></div>
                    <div className="h-3 w-24 bg-stone-100 rounded"></div>
                  </div>
                </div>
                <div className="flex flex-col items-end gap-2">
                  <div className="h-5 w-16 bg-stone-200 rounded-full"></div>
                  <div className="h-3 w-12 bg-stone-100 rounded"></div>
                </div>
              </div>
            ))}
          </div>
        ) : history.length === 0 ? (
            <div className="text-center py-16 bg-white/50 rounded-[2rem] border-2 border-dashed border-stone-200">
                <p className="text-stone-400 font-medium mb-3">No inspections on record.</p>
                <button onClick={onStartNew} className="text-rose-600 font-bold text-sm hover:text-rose-700">Initialize First Check</button>
            </div>
        ) : (
            <div className="space-y-4">
                {history.map((record) => (
                    <div 
                        key={record.id} 
                        onClick={() => onViewReport(record.id)}
                        className="bg-white p-5 rounded-[1.5rem] border border-stone-100 shadow-sm flex items-center justify-between hover:shadow-md transition-shadow cursor-pointer"
                    >
                        <div className="flex items-center gap-4">
                            <div className={`w-2 h-12 rounded-full ${record.status === 'Pass' ? 'bg-emerald-500' : record.status === 'Fail' ? 'bg-rose-500' : 'bg-amber-500'}`}></div>
                            <div>
                                <h4 className="font-bold text-neutral-900 text-lg">{record.businessName}</h4>
                                <p className="text-xs text-stone-500 font-medium">{new Date(record.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })} • {record.location}</p>
                            </div>
                        </div>
                        <div className="flex flex-col items-end gap-2">
                            <span className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider border ring-1 ring-inset ${getStatusStyle(record.status)}`}>
                                {record.status}
                            </span>
                            <span className="text-xs font-bold text-stone-400">Score: <span className="text-neutral-900">{record.score}</span></span>
                        </div>
                    </div>
                ))}
            </div>
        )}
      </div>
    </div>
  );
};

export default Dashboard;