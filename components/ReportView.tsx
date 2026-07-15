import React, { useState, useMemo } from 'react';
import { FinalReport, BusinessInfo, InspectionStep, InspectionStatus } from '../types';

interface ReportViewProps {
  report: FinalReport;
  businessInfo: BusinessInfo;
  inspectionSteps: InspectionStep[];
  onRestart: () => void;
  onReinspect: (failedStepIds: string[]) => void;
}

const ReportView: React.FC<ReportViewProps> = ({ report, businessInfo, inspectionSteps, onRestart, onReinspect }) => {
  const [activeTab, setActiveTab] = useState<'summary' | 'violations' | 'costs'>('summary');

  const getScoreColor = (score: number) => {
    if (score >= 90) return 'text-emerald-600';
    if (score >= 70) return 'text-amber-600';
    return 'text-rose-600';
  };

  const failedSteps = useMemo(
    () => inspectionSteps.filter(s => 
      s.result?.status === InspectionStatus.FAIL || 
      s.result?.status === InspectionStatus.WARNING
    ),
    [inspectionSteps]
  );
  
  const skippedSteps = useMemo(
    () => inspectionSteps.filter(s => s.skipped),
    [inspectionSteps]
  );

  const handleReinspectClick = () => {
    const ids = failedSteps.map(s => s.id);
    onReinspect(ids);
  };

  const renderBoundingBoxes = (step: InspectionStep) => {
    if (!step.result?.box_2d) return null;
    
    return step.result.box_2d
      .filter(box => {
        const width = box.xmax - box.xmin;
        const height = box.ymax - box.ymin;
        
        // Filter hallucinations
        if (width > 900 || height > 900) return false;
        if (width < 20 || height < 20) return false;
        if (box.xmin < 50 && box.xmax > 950 && box.ymin < 50 && box.ymax > 950) return false;
        
        return true;
      })
      .map((box, idx) => (
        <div
            key={idx}
            className="absolute border-4 border-rose-500 rounded-lg shadow-[0_0_15px_rgba(225,29,72,0.8)] z-10"
            style={{
                top: `${box.ymin / 10}%`,
                left: `${box.xmin / 10}%`,
                height: `${(box.ymax - box.ymin) / 10}%`,
                width: `${(box.xmax - box.xmin) / 10}%`,
            }}
        >
            <span className="absolute -top-8 left-0 bg-rose-600 text-white text-[10px] font-bold px-3 py-1 rounded-md shadow-md whitespace-nowrap uppercase tracking-wider">
                {box.label}
            </span>
        </div>
      ));
  };

  return (
    <div className="h-full bg-[#FDFBF7] flex flex-col overflow-hidden">
      <div className="bg-white px-6 pt-6 pb-0 shadow-sm z-20 flex-shrink-0 border-b border-stone-200">
        <div className="flex justify-between items-start mb-6">
            <div>
                <h1 className="text-2xl font-bold text-neutral-900 tracking-tight">Compliance Report</h1>
                <p className="text-sm text-stone-500 mt-1">{new Date().toLocaleDateString()}</p>
            </div>
            <div className="text-right">
                <p className="text-xs font-bold text-stone-400 uppercase tracking-widest">{businessInfo.name}</p>
                <p className="text-xs font-semibold text-neutral-900">{businessInfo.location}</p>
            </div>
        </div>
        
        <div className="flex gap-8">
            <button 
                onClick={() => setActiveTab('summary')}
                className={`pb-4 text-sm font-bold transition-all border-b-[3px] ${activeTab === 'summary' ? 'border-neutral-900 text-neutral-900' : 'border-transparent text-stone-400 hover:text-stone-600'}`}
            >
                Executive Summary
            </button>
            <button 
                onClick={() => setActiveTab('violations')}
                className={`pb-4 text-sm font-bold transition-all border-b-[3px] ${activeTab === 'violations' ? 'border-rose-600 text-rose-600' : 'border-transparent text-stone-400 hover:text-stone-600'}`}
            >
                Violations <span className="ml-1 bg-stone-100 text-stone-600 px-1.5 py-0.5 rounded-full text-[10px]">{report.detailedViolations.length}</span>
            </button>
            <button 
                onClick={() => setActiveTab('costs')}
                className={`pb-4 text-sm font-bold transition-all border-b-[3px] ${activeTab === 'costs' ? 'border-neutral-900 text-neutral-900' : 'border-transparent text-stone-400 hover:text-stone-600'}`}
            >
                Financials
            </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-6 scroll-smooth bg-premium-gradient">
        <div className="max-w-4xl mx-auto space-y-8 pb-20">
            
            {activeTab === 'summary' && (
                <div className="space-y-6 animate-fade-in">
                    <div className="bg-white rounded-[2rem] p-8 shadow-sm border border-stone-100 flex flex-col md:flex-row items-center gap-10">
                        <div className="text-center md:text-left">
                            <h2 className="text-stone-400 text-xs font-bold uppercase tracking-widest mb-2">Overall Compliance Score</h2>
                            <div className={`text-7xl font-black tracking-tighter ${getScoreColor(report.overallScore)}`}>
                                {report.overallScore}
                            </div>
                            <p className="text-sm text-stone-500 mt-2 font-medium">Readiness Index: <span className="text-neutral-900">{report.readinessScore}%</span></p>
                        </div>
                        <div className="flex-1 w-full grid grid-cols-2 gap-4">
                            <div className="p-5 bg-rose-50 rounded-2xl border border-rose-100 text-center">
                                <span className="block text-rose-900 font-black text-2xl">{report.criticalViolations}</span>
                                <span className="text-rose-700 text-[10px] font-bold uppercase tracking-widest">Critical</span>
                            </div>
                            <div className="p-5 bg-amber-50 rounded-2xl border border-amber-100 text-center">
                                <span className="block text-amber-900 font-black text-2xl">{report.majorViolations}</span>
                                <span className="text-amber-700 text-[10px] font-bold uppercase tracking-widest">Major</span>
                            </div>
                        </div>
                    </div>

                    <div className="bg-white rounded-[2rem] p-8 shadow-sm border border-stone-100">
                        <h3 className="text-lg font-bold text-neutral-900 mb-4 tracking-tight">Inspector's Analysis</h3>
                        <p className="text-stone-600 leading-loose font-medium text-sm">{report.summary}</p>
                        {skippedSteps.length > 0 && (
                            <div className="mt-6 p-5 bg-blue-50 rounded-xl border border-blue-100">
                                <h4 className="text-xs font-bold text-blue-900 uppercase tracking-widest mb-3">Skipped Steps ({skippedSteps.length})</h4>
                                <div className="space-y-2">
                                    {skippedSteps.map((step, idx) => (
                                        <div key={idx} className="text-sm text-blue-800">
                                            <span className="font-semibold">{step.title}</span>
                                            {step.skipReason && <span className="text-blue-600"> - {step.skipReason}</span>}
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>

                    <div className="bg-white rounded-[2rem] p-8 shadow-sm border border-stone-100">
                        <h3 className="text-lg font-bold text-neutral-900 mb-6 tracking-tight">Prioritized Remediation</h3>
                        <div className="space-y-4">
                            {report.actionItems.map((item, idx) => (
                                <div key={idx} className="flex items-start gap-4 p-4 bg-stone-50 rounded-xl border border-stone-100">
                                    <span className={`px-2 py-1 rounded text-[10px] font-bold uppercase tracking-wider border flex-shrink-0 mt-0.5 ${
                                        item.priority === 'High' ? 'bg-rose-100 text-rose-800 border-rose-200' : 
                                        item.priority === 'Medium' ? 'bg-amber-100 text-amber-800 border-amber-200' : 'bg-blue-100 text-blue-800 border-blue-200'
                                    }`}>
                                        {item.priority}
                                    </span>
                                    <p className="text-neutral-800 text-sm font-semibold leading-relaxed">{item.task}</p>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            )}

            {activeTab === 'violations' && (
                <div className="space-y-8 animate-fade-in">
                    {report.detailedViolations.length === 0 && (
                        <div className="text-center py-20">
                             <div className="w-20 h-20 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-6">
                                <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                             </div>
                            <h3 className="text-xl font-bold text-neutral-900">Zero Violations Detected</h3>
                            <p className="text-stone-500 mt-2">Your establishment is fully compliant.</p>
                        </div>
                    )}
                    
                    {report.detailedViolations.map((violation, idx) => {
                        const step = inspectionSteps.find(s => s.id === violation.stepId) || inspectionSteps.find(s => s.title === violation.stepTitle);
                        return (
                            <div key={idx} className="bg-white rounded-[2rem] shadow-sm border border-stone-200 overflow-hidden group">
                                <div className={`px-6 py-4 border-b flex justify-between items-center ${
                                    violation.severity === 'Critical' ? 'bg-rose-50 border-rose-100 text-rose-900' : 'bg-amber-50 border-amber-100 text-amber-900'
                                }`}>
                                    <div className="flex items-center gap-3">
                                        <div className={`w-2 h-2 rounded-full ${violation.severity === 'Critical' ? 'bg-rose-600' : 'bg-amber-600'}`}></div>
                                        <span className="font-bold text-sm tracking-wide">
                                            {violation.severity === 'Critical' ? 'CRITICAL VIOLATION' : 'MAJOR VIOLATION'}
                                        </span>
                                    </div>
                                    <span className="text-[10px] font-bold uppercase tracking-widest opacity-60">
                                        {step?.title}
                                    </span>
                                </div>
                                
                                {step?.result?.image && (
                                    <div className="relative w-full aspect-video bg-neutral-900">
                                        <img src={step.result.image} alt="Violation" className="w-full h-full object-contain opacity-80 group-hover:opacity-100 transition-opacity" />
                                        {renderBoundingBoxes(step)}
                                    </div>
                                )}

                                <div className="p-8 space-y-6">
                                    <div>
                                        <h3 className="text-xl font-bold text-neutral-900 mb-2 leading-tight">{violation.issue}</h3>
                                        <p className="text-stone-600 text-sm leading-relaxed">{violation.explanation}</p>
                                    </div>

                                    <div className="bg-stone-50 rounded-xl p-5 border border-stone-200">
                                        <div className="flex items-center justify-between mb-3">
                                            <span className="text-[10px] font-bold text-stone-400 uppercase tracking-widest">Regulatory Code</span>
                                            <a 
                                                href={`https://www.google.com/search?q=${encodeURIComponent(violation.regulationCitation + ' ' + businessInfo.location)}`}
                                                target="_blank" 
                                                rel="noreferrer"
                                                className="text-[10px] font-bold text-rose-600 hover:text-rose-800 uppercase tracking-wider flex items-center gap-1"
                                            >
                                                Verify Code <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" /></svg>
                                            </a>
                                        </div>
                                        <p className="text-sm font-bold text-neutral-900 mb-2">{violation.regulationCitation}</p>
                                        <p className="text-sm text-stone-600 italic font-medium pl-4 border-l-2 border-rose-200">
                                            "{violation.regulationText}"
                                        </p>
                                    </div>

                                    <div className="flex justify-between items-center pt-2 border-t border-stone-100">
                                         <span className="text-stone-500 text-sm font-medium">Estimated Remediation</span>
                                         <span className="font-bold text-neutral-900 text-lg">{violation.fixCost}</span>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}

            {activeTab === 'costs' && (
                <div className="space-y-6 animate-fade-in">
                    <div className="bg-neutral-900 rounded-[2.5rem] p-10 shadow-xl text-white flex flex-col items-center justify-center text-center relative overflow-hidden">
                        <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full blur-3xl -mr-16 -mt-16 pointer-events-none"></div>
                        <h3 className="font-bold text-stone-400 text-xs uppercase tracking-widest mb-4 relative z-10">Total Estimated Cost</h3>
                        <div className="text-6xl font-black text-rose-500 mb-2 relative z-10">{report.totalEstimatedCost}</div>
                        <p className="text-sm text-stone-500 font-medium relative z-10">vs Potential Fines: $500 - $2,000+</p>
                    </div>

                    <div className="bg-white rounded-[2rem] shadow-sm border border-stone-200 overflow-hidden">
                        <table className="w-full text-left text-sm">
                            <thead className="bg-stone-50 border-b border-stone-100">
                                <tr>
                                    <th className="px-8 py-5 font-bold text-stone-500 uppercase tracking-wider text-xs">Item / Service</th>
                                    <th className="px-8 py-5 font-bold text-stone-500 uppercase tracking-wider text-xs text-right">Est. Cost</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-stone-50">
                                {report.costBreakdown.map((item, idx) => (
                                    <tr key={idx} className="hover:bg-stone-50 transition-colors">
                                        <td className="px-8 py-5 text-neutral-700 font-medium">{item.item}</td>
                                        <td className="px-8 py-5 text-neutral-900 font-bold text-right">{item.estimatedCost}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}
        </div>
      </div>

      <div className="bg-white border-t border-stone-200 p-6 shadow-[0_-10px_40px_-10px_rgba(0,0,0,0.05)] z-40 flex flex-col gap-4">
         {failedSteps.length > 0 && (
             <button 
                onClick={handleReinspectClick}
                className="w-full bg-rose-600 hover:bg-rose-700 text-white font-bold py-4 px-6 rounded-2xl shadow-lg shadow-rose-600/20 transition-transform transform active:scale-[0.99] flex items-center justify-center gap-2 text-lg"
            >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
                <span>Verify Fixes</span>
            </button>
         )}
         <button 
            onClick={onRestart}
            className="w-full text-stone-500 font-bold py-2 hover:text-neutral-900 text-sm uppercase tracking-wide transition-colors"
        >
            Start New Inspection
        </button>
      </div>

    </div>
  );
};

export default ReportView;