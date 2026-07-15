import React, { useState } from 'react';
import { BusinessInfo, BusinessType } from '../types';

interface IntakeFormProps {
  onComplete: (info: BusinessInfo) => void;
  onCancel: () => void;
  isLoading: boolean;
}

const IntakeForm: React.FC<IntakeFormProps> = ({ onComplete, onCancel, isLoading }) => {
  const [formData, setFormData] = useState<BusinessInfo>({
    name: '',
    type: BusinessType.RESTAURANT,
    location: '',
    capacity: '',
    specialConsiderations: [],
  });

  const specialOptions = [
    'Alcohol Service',
    'Outdoor Seating',
    'Catering',
    'Raw Seafood (Sushi)',
    'Fermentation',
    'Delivery'
  ];

  const handleToggleSpecial = (option: string) => {
    setFormData(prev => {
      const exists = prev.specialConsiderations.includes(option);
      return {
        ...prev,
        specialConsiderations: exists
          ? prev.specialConsiderations.filter(item => item !== option)
          : [...prev.specialConsiderations, option]
      };
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onComplete(formData);
  };

  if (isLoading) {
      return (
          <div className="flex flex-col items-center justify-center h-full p-8 text-center animate-fade-in bg-[#FDFBF7]">
              <div className="relative mb-8">
                  <div className="w-24 h-24 border-4 border-stone-200 rounded-full"></div>
                  <div className="absolute top-0 left-0 w-24 h-24 border-4 border-rose-600 border-t-transparent rounded-full animate-spin"></div>
                  <div className="absolute inset-0 flex items-center justify-center">
                    <img src="https://iili.io/funig1V.png" className="w-10 h-10 object-contain opacity-50" />
                  </div>
              </div>
              <h2 className="text-2xl font-bold text-neutral-900 mb-2 tracking-tight">Constructing Plan</h2>
              <p className="text-stone-500 text-sm max-w-xs mx-auto font-medium">Analyzing local regulations for {formData.location || 'your area'}...</p>
          </div>
      )
  }

  return (
    <div className="h-full bg-[#FDFBF7] flex flex-col animate-fade-in">
        {/* Premium Navbar */}
        <div className="bg-white/80 backdrop-blur-md border-b border-stone-200 px-6 py-5 flex items-center gap-4 sticky top-0 z-30">
            <button onClick={onCancel} className="w-10 h-10 rounded-full bg-stone-50 flex items-center justify-center text-stone-500 hover:text-neutral-900 hover:bg-stone-100 transition-colors">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
            </button>
            <h1 className="font-bold text-neutral-900 text-lg tracking-tight">Profile Setup</h1>
        </div>

        <div className="flex-1 overflow-y-auto p-6 pb-24">
            <form onSubmit={handleSubmit} className="max-w-xl mx-auto space-y-8">
                
                {/* Section 1: Business Identity */}
                <div className="bg-white p-8 rounded-[2rem] shadow-sm border border-stone-100">
                    <h2 className="text-xs font-bold text-rose-500 uppercase tracking-widest mb-6 flex items-center gap-2">
                        01. Identity
                    </h2>
                    
                    <div className="space-y-6">
                        <div className="space-y-1">
                             <label className="text-[10px] font-bold text-stone-400 uppercase tracking-widest ml-3">Business Name</label>
                             <input
                                required
                                type="text"
                                className="w-full px-5 py-4 bg-stone-50 border border-stone-200 rounded-2xl focus:ring-2 focus:ring-neutral-900 focus:border-transparent outline-none transition-all font-medium text-neutral-900 placeholder:text-stone-400"
                                placeholder="e.g. Joe's Bistro"
                                value={formData.name}
                                onChange={e => setFormData({ ...formData, name: e.target.value })}
                            />
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                            <div className="space-y-1">
                                <label className="text-[10px] font-bold text-stone-400 uppercase tracking-widest ml-3">Establishment Type</label>
                                <div className="relative">
                                    <select
                                        className="w-full px-5 py-4 bg-stone-50 border border-stone-200 rounded-2xl focus:ring-2 focus:ring-neutral-900 outline-none text-neutral-900 font-medium appearance-none"
                                        value={formData.type}
                                        onChange={e => setFormData({ ...formData, type: e.target.value as BusinessType })}
                                    >
                                    {Object.values(BusinessType).map(type => (
                                        <option key={type} value={type}>{type}</option>
                                    ))}
                                    </select>
                                    <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-stone-500">
                                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>
                                    </div>
                                </div>
                            </div>
                             <div className="space-y-1">
                                 <label className="text-[10px] font-bold text-stone-400 uppercase tracking-widest ml-3">Location</label>
                                 <input
                                    required
                                    type="text"
                                    className="w-full px-5 py-4 bg-stone-50 border border-stone-200 rounded-2xl focus:ring-2 focus:ring-neutral-900 focus:border-transparent outline-none transition-all font-medium text-neutral-900 placeholder:text-stone-400"
                                    placeholder="City, State"
                                    value={formData.location}
                                    onChange={e => setFormData({ ...formData, location: e.target.value })}
                                />
                            </div>
                        </div>

                         <div className="space-y-1">
                             <label className="text-[10px] font-bold text-stone-400 uppercase tracking-widest ml-3">Capacity</label>
                             <input
                                required
                                type="text"
                                className="w-full px-5 py-4 bg-stone-50 border border-stone-200 rounded-2xl focus:ring-2 focus:ring-neutral-900 focus:border-transparent outline-none transition-all font-medium text-neutral-900 placeholder:text-stone-400"
                                placeholder="e.g. 50 seats / 200 daily covers"
                                value={formData.capacity}
                                onChange={e => setFormData({ ...formData, capacity: e.target.value })}
                            />
                        </div>
                    </div>
                </div>

                {/* Section 2: Operational Details */}
                <div className="bg-white p-8 rounded-[2rem] shadow-sm border border-stone-100">
                    <h2 className="text-xs font-bold text-rose-500 uppercase tracking-widest mb-6 flex items-center gap-2">
                         02. Operational Scope
                    </h2>
                    
                    <div className="grid grid-cols-2 gap-3">
                        {specialOptions.map(option => (
                        <button
                            key={option}
                            type="button"
                            onClick={() => handleToggleSpecial(option)}
                            className={`px-4 py-5 text-sm font-semibold rounded-2xl border transition-all flex flex-col items-center justify-center text-center gap-2 ${
                            formData.specialConsiderations.includes(option)
                                ? 'bg-neutral-900 border-neutral-900 text-white shadow-lg shadow-neutral-900/20'
                                : 'bg-stone-50 border-transparent text-stone-500 hover:bg-stone-100 hover:text-neutral-900'
                            }`}
                        >
                            {option}
                        </button>
                        ))}
                    </div>
                </div>
            </form>
        </div>

        {/* Floating Action Button */}
        <div className="fixed bottom-0 left-0 right-0 p-6 bg-gradient-to-t from-[#FDFBF7] to-transparent z-40">
            <button
            onClick={handleSubmit}
            className="w-full max-w-xl mx-auto bg-rose-600 hover:bg-rose-700 text-white font-bold py-5 px-6 rounded-2xl shadow-xl shadow-rose-600/30 transition-transform transform active:scale-[0.98] flex items-center justify-center gap-3 text-lg"
            >
            <span>Begin Inspection</span>
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M14 5l7 7m0 0l-7 7m7-7H3" /></svg>
            </button>
        </div>
    </div>
  );
};

export default IntakeForm;