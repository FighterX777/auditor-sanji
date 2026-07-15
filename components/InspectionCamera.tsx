import React, { useRef, useState, useEffect } from 'react';
import { InspectionStep, AnalysisResult, InspectionStatus, BusinessInfo } from '../types';
import { analyzePhoto } from '../services/aiService';

interface InspectionCameraProps {
  currentStep: InspectionStep;
  businessInfo: BusinessInfo;
  onStepComplete: (result: AnalysisResult, skipInfo?: { skipped: boolean, reason: string }) => void;
  totalSteps: number;
  currentStepIndex: number;
}

const InspectionCamera: React.FC<InspectionCameraProps> = ({ currentStep, businessInfo, onStepComplete, totalSteps, currentStepIndex }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [isCameraReady, setIsCameraReady] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null);
  const [showSkipModal, setShowSkipModal] = useState(false);
  const [showImageModal, setShowImageModal] = useState(false);
  const [analysisStage, setAnalysisStage] = useState<string>('Analyzing compliance...');
  const [cameraError, setCameraError] = useState<string | null>(null);

  // Skip logic state
  const [skipReason, setSkipReason] = useState("");
  const [customSkipReason, setCustomSkipReason] = useState("");
  const skipOptions = [
    "Don't have this equipment/area",
    "Not applicable to my business type",
    "Will add this later",
    "Other"
  ];

  useEffect(() => {
    let cancelled = false;

    if (!analysisResult) {
      startCamera(() => cancelled);
    }

    return () => {
      cancelled = true;
      stopCamera();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [analysisResult]);

  useEffect(() => {
    if (!capturedImage && videoRef.current && stream) {
      videoRef.current.srcObject = stream;
    }
  }, [capturedImage, stream]);

  const startCamera = async (isCancelled: () => boolean = () => false) => {
    setCameraError(null);
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: 'environment',
          width: { ideal: 1920 },
          height: { ideal: 1080 }
        }
      });

      // The component unmounted (or moved to the result view) while we awaited
      // the permission prompt — release the stream so the camera turns off.
      if (isCancelled()) {
        mediaStream.getTracks().forEach(track => track.stop());
        return;
      }

      setStream(mediaStream);
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
        videoRef.current.onloadedmetadata = () => {
          setIsCameraReady(true);
        };
      }
    } catch (err) {
      console.error("Error accessing camera:", err);
      if (!isCancelled()) {
        setCameraError("Camera access denied. Enable camera permissions in your device settings, then retry.");
      }
    }
  };

  const stopCamera = () => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
      setStream(null);
    }
    setIsCameraReady(false);
  };

  const validateImageQuality = (base64: string): boolean => {
    const sizeKB = (base64.length * 3) / 4 / 1024;
    if (sizeKB < 50) {
      alert("Image quality too low. Please ensure good lighting and focus.");
      return false;
    }
    return true;
  };

  const captureAndAnalyze = async () => {
    if (!videoRef.current || !canvasRef.current) {
      alert("Camera not ready. Please wait.");
      return;
    }

    const video = videoRef.current;
    if (video.readyState !== 4 || video.videoWidth === 0 || video.videoHeight === 0) {
      alert("Camera is not ready yet. Please wait a moment.");
      return;
    }

    const canvas = canvasRef.current;
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.drawImage(video, 0, 0, video.videoWidth, video.videoHeight);

    const base64Image = canvas.toDataURL('image/jpeg', 0.90).split(',')[1];
    const previewUrl = canvas.toDataURL('image/jpeg', 0.90);

    if (!validateImageQuality(base64Image)) {
      return;
    }

    // Haptic feedback on mobile
    if ('vibrate' in navigator) {
      navigator.vibrate(50);
    }

    setCapturedImage(previewUrl);
    stopCamera();
    setIsAnalyzing(true);

    // Dynamic loading messages
    const stages = [
      'Analyzing compliance...',
      'Cross-referencing regulations...',
      'Detecting violations...',
      'Finalizing assessment...'
    ];
    
    let stageIndex = 0;
    const stageInterval = setInterval(() => {
      stageIndex = (stageIndex + 1) % stages.length;
      setAnalysisStage(stages[stageIndex]);
    }, 1500);

    try {
      const result = await analyzePhoto(base64Image, currentStep.title, currentStep.requiredContext, businessInfo);
      const fullResult: AnalysisResult = { ...result, image: previewUrl };
      setAnalysisResult(fullResult);
    } catch (e) {
      console.error(e);
      alert("Analysis failed. Please check your connection and try again.");
      setCapturedImage(null);
      startCamera();
    } finally {
      clearInterval(stageInterval);
      setIsAnalyzing(false);
    }
  };

  const handleRetake = () => {
    setCapturedImage(null);
    setAnalysisResult(null);
    setShowImageModal(false);
    startCamera();
  };

  const handleConfirm = () => {
    if (analysisResult && analysisResult.status !== InspectionStatus.NEEDS_RETAKE) {
      onStepComplete(analysisResult);
      setCapturedImage(null);
      setAnalysisResult(null);
      setShowImageModal(false);
    }
  };

  const handleSkipSubmit = () => {
    const finalReason = skipReason === 'Other' ? customSkipReason : skipReason;
    if (!finalReason) return;

    const skippedResult: AnalysisResult = {
      status: InspectionStatus.SKIPPED,
      feedback: `Skipped: ${finalReason}`,
      detectedItems: [],
      recommendation: "Review later"
    };

    onStepComplete(skippedResult, { skipped: true, reason: finalReason });
    setShowSkipModal(false);
    setSkipReason("");
    setCustomSkipReason("");
    setCapturedImage(null);
    setAnalysisResult(null);
  };

  const renderBoundingBoxes = (isModal = false) => {
    if (!analysisResult?.box_2d) return null;

    return analysisResult.box_2d
      .filter(box => {
        const width = box.xmax - box.xmin;
        const height = box.ymax - box.ymin;
        
        // Aggressive hallucination filtering
        if (width > 900 || height > 900) return false;
        if (width < 20 || height < 20) return false;
        
        // Filter essentially full-screen boxes
        if (box.xmin < 50 && box.xmax > 950 && box.ymin < 50 && box.ymax > 950) return false;
        
        return true;
      })
      .map((box, idx) => (
        <div
          key={idx}
          className={`absolute border-rose-500 shadow-[0_0_10px_rgba(225,29,72,0.8)] z-20 pointer-events-none ${isModal ? 'border-[4px]' : 'border-[3px]'}`}
          style={{
            top: `${box.ymin / 10}%`,
            left: `${box.xmin / 10}%`,
            height: `${(box.ymax - box.ymin) / 10}%`,
            width: `${(box.xmax - box.xmin) / 10}%`,
          }}
        >
          <div className="absolute -top-7 left-1/2 -translate-x-1/2 bg-rose-600 text-white text-xs font-bold px-3 py-1 rounded-md shadow-lg whitespace-nowrap z-30 tracking-wider uppercase">
            {box.label}
            <div className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-rose-600"></div>
          </div>
        </div>
      ));
  };

  // --- VIEW: RESULT PAGE ---
  if (analysisResult && !isAnalyzing) {
    const isRetake = analysisResult.status === InspectionStatus.NEEDS_RETAKE;
    const isPass = analysisResult.status === InspectionStatus.PASS;
    const headerBg = isPass ? 'bg-emerald-600' : isRetake ? 'bg-neutral-800' : 'bg-rose-600';
    const statusText = isPass ? 'COMPLIANT' : isRetake ? 'IMAGE UNCLEAR' : 'VIOLATION FOUND';

    return (
      <div className="h-full flex flex-col bg-[#FDFBF7] animate-fade-in relative">
        <div className={`${headerBg} text-white px-8 py-10 pb-12 shadow-2xl relative overflow-hidden`}>
          <div className="absolute top-0 right-0 w-40 h-40 bg-white/10 rounded-full -mt-10 -mr-10 blur-2xl"></div>

          <div className="flex items-center gap-4 mb-3 relative z-10">
            <div className="p-3 bg-white/20 rounded-2xl backdrop-blur-md">
              {isPass ? (
                <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>
              ) : isRetake ? (
                <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>
              ) : (
                <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
              )}
            </div>
            <h2 className="text-3xl font-black tracking-tight">{statusText}</h2>
          </div>
          <p className="text-white/80 text-sm font-bold uppercase tracking-widest pl-1 relative z-10">{currentStep.title}</p>
        </div>

        <div className="flex-1 overflow-y-auto -mt-8 px-6 pb-6 relative z-20">
          <div className="bg-white rounded-[2rem] shadow-lg border border-stone-100 p-8 mb-5">
            <p className="text-neutral-900 text-lg font-medium leading-relaxed mb-8">
              {analysisResult.feedback}
            </p>

            <button
              onClick={() => setShowImageModal(true)}
              className="w-full flex items-center justify-center gap-3 bg-stone-50 hover:bg-stone-100 text-neutral-800 py-4 rounded-xl font-bold transition-colors border border-stone-200 mb-2"
            >
              <svg className="w-5 h-5 text-stone-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
              View {isPass ? 'Captured Photo' : 'Detected Violations'}
            </button>
          </div>

          {!isRetake && analysisResult.recommendation && (
            <div className="bg-neutral-900 rounded-[2rem] p-8 mb-4 shadow-xl text-white">
              <h3 className="text-stone-400 text-xs font-bold uppercase tracking-widest mb-3">Remediation Protocol</h3>
              <p className="text-white font-medium leading-relaxed">{analysisResult.recommendation}</p>
            </div>
          )}
        </div>

        <div className="p-6 bg-white border-t border-stone-100 flex gap-4 shadow-[0_-10px_30px_rgba(0,0,0,0.05)] z-30">
          <button
            onClick={handleRetake}
            className="flex-1 py-4 bg-stone-100 hover:bg-stone-200 text-stone-600 font-bold rounded-2xl transition-colors uppercase tracking-wide text-xs"
          >
            Retake
          </button>
          {!isRetake && (
            <button
              onClick={handleConfirm}
              className="flex-1 py-4 bg-neutral-900 hover:bg-neutral-800 text-white font-bold rounded-2xl shadow-lg shadow-neutral-900/20 transition-all active:scale-[0.98] flex justify-center items-center gap-2 text-lg"
            >
              Next Step
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" /></svg>
            </button>
          )}
        </div>

        {showImageModal && capturedImage && (
          <div className="fixed inset-0 z-50 bg-black flex flex-col">
            <div className="absolute top-0 right-0 z-[60] p-6">
              <button
                onClick={() => setShowImageModal(false)}
                className="bg-black/60 hover:bg-black/80 text-white rounded-full p-3 backdrop-blur-md transition-all border border-white/20 shadow-xl"
              >
                <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>

            <div className="w-full h-full flex items-center justify-center bg-black/95">
              <div className="relative w-full h-full">
                <img
                  src={capturedImage}
                  alt="Evidence"
                  className="w-full h-full object-contain block"
                />
                {!isRetake && (
                  <div className="absolute inset-0 w-full h-full pointer-events-none">
                    {renderBoundingBoxes(true)}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // --- VIEW: CAMERA ---
  return (
    <div className="relative w-full h-full bg-black overflow-hidden font-sans">

      <div className="absolute top-0 left-0 right-0 z-40 bg-gradient-to-b from-black/90 via-black/50 to-transparent p-6 pt-10 pointer-events-none">
        <div className="pointer-events-auto">
          <div className="flex justify-between items-center text-white mb-4">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 bg-rose-500 rounded-full animate-pulse"></span>
              <span className="text-[10px] font-bold uppercase tracking-widest opacity-80">Live Inspection</span>
            </div>
            <button
              onClick={() => setShowSkipModal(true)}
              className="text-xs font-bold text-white/80 hover:text-white uppercase tracking-widest border border-white/20 px-4 py-2 rounded-full transition-colors backdrop-blur-md hover:bg-white/10"
            >
              Skip Step
            </button>
          </div>
          <h2 className="text-3xl font-bold text-white leading-tight mb-2 drop-shadow-md">{currentStep.title}</h2>
          <div className="inline-block bg-white/10 backdrop-blur-md border border-white/10 text-white text-sm font-medium px-4 py-2 rounded-xl mt-1 shadow-lg leading-relaxed max-w-[90%]">
            {currentStep.requiredContext}
          </div>
        </div>
      </div>

      <div className="absolute inset-0 z-0 flex items-center justify-center bg-neutral-900">
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className="w-full h-full object-cover opacity-90"
        />
        <canvas ref={canvasRef} className="hidden" />

        <div className="absolute inset-0 border-[2px] border-white/10 m-6 rounded-[2rem] pointer-events-none">
          <div className="absolute top-0 left-0 w-6 h-6 border-t-4 border-l-4 border-white/80 rounded-tl-xl -mt-1 -ml-1"></div>
          <div className="absolute top-0 right-0 w-6 h-6 border-t-4 border-r-4 border-white/80 rounded-tr-xl -mt-1 -mr-1"></div>
          <div className="absolute bottom-0 left-0 w-6 h-6 border-b-4 border-l-4 border-white/80 rounded-bl-xl -mb-1 -ml-1"></div>
          <div className="absolute bottom-0 right-0 w-6 h-6 border-b-4 border-r-4 border-white/80 rounded-br-xl -mb-1 -mr-1"></div>
        </div>
      </div>

      {isAnalyzing && (
        <div className="absolute inset-0 flex flex-col items-center justify-center z-50 bg-neutral-900/90 backdrop-blur-md animate-fade-in">
          <div className="relative">
            <div className="w-20 h-20 border-4 border-white/10 rounded-full"></div>
            <div className="absolute top-0 left-0 w-20 h-20 border-4 border-rose-500 border-t-transparent rounded-full animate-spin"></div>
          </div>
          <p className="text-white font-bold text-lg tracking-widest uppercase mt-8 animate-pulse">{analysisStage}</p>
        </div>
      )}

      {!isAnalyzing && isCameraReady && (
        <div className="absolute bottom-16 left-0 right-0 flex justify-center z-30 pointer-events-none">
          <button
            onClick={captureAndAnalyze}
            className="pointer-events-auto w-24 h-24 rounded-full border-[4px] border-white/30 flex items-center justify-center bg-white/10 hover:bg-white/20 active:scale-95 transition-all shadow-2xl backdrop-blur-sm group"
            aria-label="Capture Photo"
          >
            <div className="w-16 h-16 rounded-full bg-white shadow-lg group-hover:scale-95 transition-transform"></div>
          </button>
        </div>
      )}

      {!isAnalyzing && !isCameraReady && !cameraError && (
        <div className="absolute bottom-16 left-0 right-0 flex justify-center z-30">
          <div className="text-white text-sm font-bold bg-black/60 px-6 py-3 rounded-full backdrop-blur-md">
            Initializing camera...
          </div>
        </div>
      )}

      {cameraError && !isAnalyzing && (
        <div className="absolute inset-0 z-50 bg-neutral-900/95 backdrop-blur-md flex flex-col items-center justify-center p-8 text-center animate-fade-in">
          <div className="w-16 h-16 rounded-full bg-rose-500/20 text-rose-400 flex items-center justify-center mb-6">
            <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" /></svg>
          </div>
          <h2 className="text-xl font-bold text-white mb-2 tracking-tight">Camera Unavailable</h2>
          <p className="text-stone-400 text-sm max-w-xs mb-8 font-medium leading-relaxed">{cameraError}</p>
          <div className="flex flex-col gap-3 w-full max-w-xs">
            <button
              onClick={() => startCamera()}
              className="w-full py-4 bg-white text-neutral-900 font-bold rounded-2xl active:scale-[0.98] transition-transform"
            >
              Retry Camera
            </button>
            <button
              onClick={() => setShowSkipModal(true)}
              className="w-full py-4 text-white/70 hover:text-white font-bold text-sm uppercase tracking-wide transition-colors"
            >
              Skip This Step
            </button>
          </div>
        </div>
      )}

      <div className="absolute bottom-6 left-0 right-0 px-8 z-30 pointer-events-none">
        <div className="max-w-xs mx-auto">
          <div className="flex justify-between items-center mb-2">
            <span className="text-white/50 text-[10px] font-bold uppercase tracking-[0.2em]">Step {currentStepIndex + 1} of {totalSteps}</span>
            <span className="text-white/50 text-[10px] font-bold uppercase tracking-[0.2em]">{Math.round(((currentStepIndex) / totalSteps) * 100)}%</span>
          </div>
          <div className="w-full h-1.5 bg-white/10 rounded-full overflow-hidden">
            <div
              className="h-full bg-rose-500 rounded-full transition-all duration-500"
              style={{ width: `${(currentStepIndex / totalSteps) * 100}%` }}
            ></div>
          </div>
        </div>
      </div>

      {showSkipModal && (
        <div className="absolute inset-0 z-50 bg-black/90 backdrop-blur-xl flex items-center justify-center p-6">
          <div className="bg-white rounded-[2rem] w-full max-w-sm p-8 shadow-2xl animate-fade-in-up">
            <h3 className="text-xl font-bold text-neutral-900 mb-6 tracking-tight">Skip Inspection Step?</h3>
            <div className="space-y-3 mb-6">
              {skipOptions.map(option => (
                <button
                  key={option}
                  onClick={() => setSkipReason(option)}
                  className={`w-full text-left p-4 rounded-xl text-sm font-medium border transition-all ${skipReason === option
                      ? 'bg-neutral-900 border-neutral-900 text-white shadow-lg'
                      : 'border-stone-200 text-stone-600 hover:bg-stone-50'
                    }`}
                >
                  {option}
                </button>
              ))}
            </div>
            {skipReason === 'Other' && (
              <input
                type="text"
                placeholder="Please specify reason..."
                className="w-full border border-stone-300 rounded-xl p-4 mb-6 text-sm focus:ring-2 focus:ring-neutral-900 outline-none"
                value={customSkipReason}
                onChange={(e) => setCustomSkipReason(e.target.value)}
              />
            )}
            <div className="flex gap-4">
              <button
                onClick={() => setShowSkipModal(false)}
                className="flex-1 py-4 text-stone-500 font-bold hover:text-neutral-900 rounded-xl transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleSkipSubmit}
                disabled={!skipReason || (skipReason === 'Other' && !customSkipReason)}
                className="flex-1 py-4 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl disabled:opacity-50 shadow-lg shadow-rose-600/20"
              >
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default InspectionCamera;