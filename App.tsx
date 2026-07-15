import React, { useState, useEffect } from 'react';
import { AppPhase, BusinessInfo, InspectionPlan, InspectionStep, AnalysisResult, FinalReport, User } from './types';
import { generateInspectionPlan, generateFinalReport } from './services/aiService';
import { supabaseService } from './services/supabaseService';
import IntakeForm from './components/IntakeForm';
import InspectionCamera from './components/InspectionCamera';
import ReportView from './components/ReportView';
import Auth from './components/Auth';
import Dashboard from './components/Dashboard';

const App: React.FC = () => {
  const [phase, setPhase] = useState<AppPhase>(AppPhase.AUTH);
  const [user, setUser] = useState<User | null>(null);
  const [businessInfo, setBusinessInfo] = useState<BusinessInfo | null>(null);
  const [inspectionPlan, setInspectionPlan] = useState<InspectionPlan | null>(null);
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [finalReport, setFinalReport] = useState<FinalReport | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  useEffect(() => {
    // Check for existing session via Supabase service
    const existingUser = supabaseService.getCurrentUser();
    if (existingUser) {
        setUser(existingUser);
        setPhase(AppPhase.DASHBOARD);
    }
  }, []);

  // -- AUTH HANDLERS --
  const handleLogin = (loggedInUser: User) => {
      setUser(loggedInUser);
      setPhase(AppPhase.DASHBOARD);
  };

  const handleLogout = () => {
      supabaseService.logout();
      setUser(null);
      setPhase(AppPhase.AUTH);
      // Reset all state
      setBusinessInfo(null);
      setInspectionPlan(null);
      setFinalReport(null);
  };

  // -- DASHBOARD HANDLERS --
  const handleStartNew = () => {
      setPhase(AppPhase.INTAKE);
      // Reset inspection state
      setBusinessInfo(null);
      setInspectionPlan(null);
      setFinalReport(null);
      setCurrentStepIndex(0);
  };

  const handleViewReport = async (reportId: string) => {
      setIsProcessing(true);
      try {
          const data = await supabaseService.getInspection(reportId);
          if (data) {
              setFinalReport(data.report);
              setBusinessInfo(data.businessInfo);
              setInspectionPlan({ steps: data.steps });
              setPhase(AppPhase.REPORT);
          } else {
              alert('Failed to load report');
          }
      } catch (error) {
          console.error('Error loading report:', error);
          alert('Error loading report');
      } finally {
          setIsProcessing(false);
      }
  };

  const handleCancelIntake = () => {
      setPhase(AppPhase.DASHBOARD);
  };

  // -- INTAKE -> INSPECTION --
  const handleIntakeComplete = async (info: BusinessInfo) => {
    setIsProcessing(true);
    setBusinessInfo(info);
    try {
      const plan = await generateInspectionPlan(info);
      setInspectionPlan(plan);
      setPhase(AppPhase.INSPECTION);
    } catch (error) {
      console.error("Failed to generate plan", error);
      alert("Could not generate inspection plan. Please try again.");
    } finally {
      setIsProcessing(false);
    }
  };

  // -- INSPECTION STEP HANDLER --
  const handleStepComplete = async (result: AnalysisResult, skipInfo?: { skipped: boolean, reason: string }) => {
    if (!inspectionPlan) return;

    // Update current step with result
    const updatedSteps = [...inspectionPlan.steps];
    updatedSteps[currentStepIndex] = {
      ...updatedSteps[currentStepIndex],
      completed: true,
      result: result,
      skipped: skipInfo?.skipped || false,
      skipReason: skipInfo?.reason
    };

    setInspectionPlan({ steps: updatedSteps });

    // Find next incomplete step (supporting re-inspection flows)
    const nextIncompleteIndex = updatedSteps.findIndex((step, idx) => idx > currentStepIndex && !step.completed);
    
    if (nextIncompleteIndex !== -1) {
      setCurrentStepIndex(nextIncompleteIndex);
    } else {
      // Check if ANY steps are incomplete (loop back for reinspection cases where we jumped index)
      const anyIncomplete = updatedSteps.findIndex(s => !s.completed);
      if (anyIncomplete !== -1) {
          setCurrentStepIndex(anyIncomplete);
      } else {
          // Finished all steps
          finishInspection(updatedSteps);
      }
    }
  };

  // -- INSPECTION -> REPORT --
  const finishInspection = async (steps: InspectionStep[]) => {
    if (!businessInfo) return;
    setIsProcessing(true);
    setPhase(AppPhase.REPORT); 
    
    try {
      const report = await generateFinalReport(businessInfo, steps);
      setFinalReport(report);
      // Save to history in Supabase
      await supabaseService.saveInspection(report, businessInfo, steps);
    } catch (error) {
      console.error("Failed to generate report", error);
      alert("Error creating final report. It may be available in your dashboard later.");
    } finally {
      setIsProcessing(false);
    }
  };

  // -- REPORT HANDLERS --
  const handleReinspect = (failedStepIds: string[]) => {
    if (!inspectionPlan) return;

    // Reset status of failed steps
    const updatedSteps = inspectionPlan.steps.map(step => {
        if (failedStepIds.includes(step.id)) {
            return { ...step, completed: false, result: undefined, skipped: false };
        }
        return step;
    });

    setInspectionPlan({ steps: updatedSteps });
    
    // Set index to the first failed step
    const firstFailedIndex = updatedSteps.findIndex(s => !s.completed);
    setCurrentStepIndex(firstFailedIndex !== -1 ? firstFailedIndex : 0);
    
    setPhase(AppPhase.INSPECTION);
  };

  const handleReturnToDashboard = () => {
    setPhase(AppPhase.DASHBOARD);
    setBusinessInfo(null);
    setInspectionPlan(null);
    setFinalReport(null);
    setCurrentStepIndex(0);
  };

  // -- RENDER ROUTER --

  if (phase === AppPhase.AUTH) {
      return <Auth onLogin={handleLogin} />;
  }

  if (phase === AppPhase.DASHBOARD && user) {
      return <Dashboard user={user} onStartNew={handleStartNew} onLogout={handleLogout} onViewReport={handleViewReport} />;
  }

  if (phase === AppPhase.INTAKE) {
    return <IntakeForm onComplete={handleIntakeComplete} onCancel={handleCancelIntake} isLoading={isProcessing} />;
  }

  if (phase === AppPhase.INSPECTION && inspectionPlan && businessInfo) {
    return (
      <InspectionCamera 
        currentStep={inspectionPlan.steps[currentStepIndex]}
        businessInfo={businessInfo}
        onStepComplete={handleStepComplete}
        totalSteps={inspectionPlan.steps.length}
        currentStepIndex={currentStepIndex}
      />
    );
  }

  if (phase === AppPhase.REPORT) {
    if (!finalReport || !businessInfo || !inspectionPlan) {
         return (
             <div className="flex flex-col items-center justify-center h-screen bg-[#FDFBF7]">
                  <div className="w-16 h-16 border-4 border-neutral-900 border-t-transparent rounded-full animate-spin mb-6"></div>
                  <h2 className="text-2xl font-bold text-neutral-900">Generating Report</h2>
                  <p className="text-stone-500 mt-2 font-medium">Analyzing results and calculating costs...</p>
                  <p className="text-stone-400 mt-1 text-sm">This usually takes 5-10 seconds</p>
             </div>
         );
    }
    return (
        <ReportView 
            report={finalReport} 
            businessInfo={businessInfo} 
            inspectionSteps={inspectionPlan.steps}
            onRestart={handleReturnToDashboard} 
            onReinspect={handleReinspect}
        />
    );
  }

  return <div className="p-4">Unknown State</div>;
};

export default App;