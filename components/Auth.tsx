import React, { useState } from 'react';
import { supabaseService } from '../services/supabaseService';
import { User } from '../types';

interface AuthProps {
  onLogin: (user: User) => void;
}

const Auth: React.FC<AuthProps> = ({ onLogin }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [isLogin, setIsLogin] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    
    // Basic Client-side Validation
    if (!email.trim() || !email.includes('@')) {
        setErrorMsg("Please enter a valid email address.");
        return;
    }
    if (!password.trim()) {
        setErrorMsg("Please enter your passcode.");
        return;
    }
    if (!isLogin && (!firstName.trim() || !lastName.trim())) {
        setErrorMsg("Please enter your full name.");
        return;
    }

    setIsLoading(true);
    
    try {
      let user: User;

      if (isLogin) {
        // Strict Login
        user = await supabaseService.login(email.trim());
      } else {
        // Registration
        const fullName = `${firstName.trim()} ${lastName.trim()}`;
        user = await supabaseService.signup(email.trim(), fullName);
      }

      onLogin(user);
    } catch (error: any) {
      console.error("Authentication Error:", error);
      // Display friendly error message
      setErrorMsg(error.message || "Authentication failed. Please check your connection.");
    } finally {
      setIsLoading(false);
    }
  };

  const toggleMode = () => {
    setIsLogin(!isLogin);
    setErrorMsg(null);
    // Clear sensitive fields on toggle
    setPassword('');
  };

  return (
    <div className="h-full w-full bg-[#FDFBF7] flex items-center justify-center p-6 relative overflow-hidden">
      
      {/* Premium Ambient Background */}
      <div className="absolute top-[-20%] left-[-10%] w-[800px] h-[800px] bg-rose-100/40 rounded-full blur-[120px] pointer-events-none opacity-60"></div>
      <div className="absolute bottom-[-10%] right-[-10%] w-[600px] h-[600px] bg-stone-200/40 rounded-full blur-[100px] pointer-events-none opacity-60"></div>

      <div className="bg-white/60 backdrop-blur-2xl w-full max-w-[420px] p-10 rounded-[2.5rem] shadow-[0_20px_60px_-15px_rgba(0,0,0,0.05)] border border-white/50 relative z-10 animate-fade-in-up">
        
        {/* Logo & Header */}
        <div className="text-center mb-10">
          <div className="mx-auto flex items-center justify-center mb-6 relative group">
             <div className="absolute inset-0 bg-rose-500/20 blur-xl rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-700"></div>
             <img 
              src="https://iili.io/funig1V.png" 
              alt="Auditor Sanji" 
              className="w-24 h-24 object-contain drop-shadow-xl relative z-10 transform transition-transform duration-500 hover:scale-105" 
             />
          </div>
          <h1 className="text-3xl font-bold text-neutral-900 tracking-tight">Auditor Sanji</h1>
          <p className="text-stone-500 font-medium mt-2 text-sm tracking-wide uppercase">AI Compliance Auditor</p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-5">
          
          {!isLogin && (
            <div className="grid grid-cols-2 gap-4 animate-fade-in">
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-stone-400 uppercase tracking-widest ml-3">First Name</label>
                <input 
                  type="text" 
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  className="w-full px-5 py-3.5 bg-white border border-stone-200 rounded-2xl focus:ring-2 focus:ring-neutral-900 focus:border-transparent outline-none transition-all font-medium text-neutral-800 placeholder:text-stone-300 shadow-sm"
                  placeholder="Jane"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-stone-400 uppercase tracking-widest ml-3">Last Name</label>
                <input 
                  type="text" 
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  className="w-full px-5 py-3.5 bg-white border border-stone-200 rounded-2xl focus:ring-2 focus:ring-neutral-900 focus:border-transparent outline-none transition-all font-medium text-neutral-800 placeholder:text-stone-300 shadow-sm"
                  placeholder="Doe"
                />
              </div>
            </div>
          )}

          <div className="space-y-1">
            <label className="text-[10px] font-bold text-stone-400 uppercase tracking-widest ml-3">Email Access</label>
            <input 
              type="email" 
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-5 py-3.5 bg-white border border-stone-200 rounded-2xl focus:ring-2 focus:ring-neutral-900 focus:border-transparent outline-none transition-all font-medium text-neutral-800 placeholder:text-stone-300 shadow-sm"
              placeholder="manager@establishment.com"
            />
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-bold text-stone-400 uppercase tracking-widest ml-3">Passcode</label>
            <input 
              type="password" 
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-5 py-3.5 bg-white border border-stone-200 rounded-2xl focus:ring-2 focus:ring-neutral-900 focus:border-transparent outline-none transition-all font-medium text-neutral-800 shadow-sm"
              placeholder="••••••••"
            />
          </div>

          {/* Error Message Display */}
          {errorMsg && (
            <div className="bg-rose-50 border border-rose-100 rounded-xl p-4 flex items-start gap-3 animate-fade-in">
                <svg className="w-5 h-5 text-rose-500 flex-shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
                <p className="text-rose-800 text-sm font-medium leading-tight">{errorMsg}</p>
            </div>
          )}

          <button 
            type="submit" 
            disabled={isLoading}
            className="w-full bg-neutral-900 hover:bg-neutral-800 text-white font-bold py-4 rounded-2xl shadow-lg shadow-neutral-900/20 transition-all transform hover:scale-[1.02] active:scale-[0.98] disabled:opacity-70 flex justify-center items-center mt-4 group"
          >
            {isLoading ? (
               <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
            ) : (
               <span className="flex items-center gap-2">
                 {isLogin ? 'Sign In' : 'Create Account'}
                 <svg className="w-4 h-4 text-rose-500 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M14 5l7 7m0 0l-7 7m7-7H3" /></svg>
               </span>
            )}
          </button>
        </form>

        <div className="mt-8 text-center">
            <button 
                onClick={toggleMode}
                className="text-sm font-semibold text-stone-500 hover:text-neutral-900 transition-colors"
            >
                {isLogin ? "New to Auditor Sanji? Apply for Access" : "Already a member? Sign In"}
            </button>
        </div>
      </div>

      <div className="absolute bottom-8 text-stone-400 text-[10px] font-bold tracking-widest uppercase opacity-60">
        © {new Date().getFullYear()} Auditor Sanji
      </div>
    </div>
  );
};

export default Auth;