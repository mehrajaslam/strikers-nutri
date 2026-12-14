import { useEffect, useRef, useState } from 'react';
import { FoodImage } from '../components/FoodImage';
import { useNutrition } from '../context/NutritionContext';
import { DEFAULT_SCAN_RESULT } from '../data/seedData';
import type { AppTab, ScanResult } from '../types/nutrition';

interface ScanFoodViewProps {
  onNavigate: (tab: AppTab) => void;
}

export function ScanFoodView({ onNavigate }: ScanFoodViewProps) {
  const { addScannedMeal } = useNutrition();
  const [scanResult, setScanResult] = useState<ScanResult>(DEFAULT_SCAN_RESULT);
  const [portion, setPortion] = useState<number>(1.0);
  const [addedToPlan, setAddedToPlan] = useState(false);
  const [flashOn, setFlashOn] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);
  const [mealPrompt, setMealPrompt] = useState('');
  const [cameraActive, setCameraActive] = useState(false);
  const [autoScan, setAutoScan] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const scanningRef = useRef(false);

  useEffect(() => {
    scanningRef.current = scanning;
  }, [scanning]);

  useEffect(() => {
    if (cameraActive && videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
      void videoRef.current.play().catch(() => {});
    }
  }, [cameraActive]);

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  function stopCamera() {
    setAutoScan(false);
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  }

  async function toggleCamera() {
    if (cameraActive) {
      stopCamera();
      return;
    }
    setScanError(null);
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setScanError('Live camera is unavailable here. Use Upload Photo or describe your meal below.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
        audio: false,
      });
      streamRef.current = stream;
      setCameraActive(true);
    } catch {
      setScanError('Camera permission denied. Upload a photo or type your meal to scan.');
    }
  }

  const [lastPayload, setLastPayload] = useState<{
    imageBase64?: string;
    mimeType?: string;
    description?: string;
    previewUrl?: string;
  } | null>(null);

  function downscaleImageFile(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Could not read selected image file.'));
      reader.onload = () => {
        const rawUrl = typeof reader.result === 'string' ? reader.result : '';
        if (!rawUrl) {
          reject(new Error('Empty image data.'));
          return;
        }
        const img = new Image();
        img.onerror = () => resolve(rawUrl);
        img.onload = () => {
          const maxDim = 1024;
          const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
          const w = Math.max(1, Math.round(img.width * scale));
          const h = Math.max(1, Math.round(img.height * scale));
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve(rawUrl);
            return;
          }
          ctx.drawImage(img, 0, 0, w, h);
          resolve(canvas.toDataURL('image/jpeg', 0.85));
        };
        img.src = rawUrl;
      };
      reader.readAsDataURL(file);
    });
  }

  async function analyzeWithServer(payload: {
    imageBase64?: string;
    mimeType?: string;
    description?: string;
    previewUrl?: string;
  }) {
    setLastPayload(payload);
    if (payload.previewUrl) {
      setScanResult((prev) => ({
        ...prev,
        imageUrl: payload.previewUrl!,
      }));
    }
    setScanning(true);
    setScanError(null);
    setAddedToPlan(false);
    try {
      const response = await fetch('/api/scan-food', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: payload.imageBase64,
          mimeType: payload.mimeType,
          description: payload.description,
        }),
      });
      const data = (await response.json()) as Partial<ScanResult> & { error?: string };
      if (!response.ok) {
        throw new Error(data.error || 'Failed to analyze food.');
      }

      setScanResult((prev) => ({
        foodName: data.foodName || 'Scanned Meal',
        confidence: data.confidence || 94,
        calories: data.calories || 480,
        carbs: data.carbs || 48,
        fat: data.fat || 14,
        protein: data.protein || 34,
        description: data.description || 'Balanced athlete fueling meal.',
        timingCategory: data.timingCategory === 'pre' ? 'pre' : 'post',
        imageUrl: payload.previewUrl || prev.imageUrl,
        imageKey: 'salmon_bowl',
      }));
      setPortion(1.0);
    } catch (err) {
      setScanError(err instanceof Error ? err.message : 'Unable to scan meal.');
    } finally {
      setScanning(false);
    }
  }

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    stopCamera();
    try {
      const resizedDataUrl = await downscaleImageFile(file);
      void analyzeWithServer({
        imageBase64: resizedDataUrl,
        mimeType: 'image/jpeg',
        description: mealPrompt.trim() || undefined,
        previewUrl: resizedDataUrl,
      });
    } catch (err) {
      setScanError(err instanceof Error ? err.message : 'Unable to read photo.');
    }
  }

  function captureVideoDataUrl(): string | null {
    if (!videoRef.current) return null;
    const video = videoRef.current;
    if (video.readyState < 2 || video.videoWidth === 0 || video.videoHeight === 0) return null;
    const maxDim = 1024;
    const scale = Math.min(1, maxDim / Math.max(video.videoWidth, video.videoHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(video.videoWidth * scale));
    canvas.height = Math.max(1, Math.round(video.videoHeight * scale));
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/jpeg', 0.85);
  }

  function handleCaptureFrame() {
    const dataUrl = captureVideoDataUrl();
    if (!dataUrl) {
      setScanError('Camera is still warming up—wait a moment and tap Capture & Scan again.');
      return;
    }
    stopCamera();
    void analyzeWithServer({
      imageBase64: dataUrl,
      mimeType: 'image/jpeg',
      description: mealPrompt.trim() || undefined,
      previewUrl: dataUrl,
    });
  }

  useEffect(() => {
    if (!cameraActive || !autoScan) return;
    const timer = window.setInterval(() => {
      if (scanningRef.current) return;
      const dataUrl = captureVideoDataUrl();
      if (!dataUrl) return;
      void analyzeWithServer({
        imageBase64: dataUrl,
        mimeType: 'image/jpeg',
        previewUrl: dataUrl,
      });
    }, 4000);
    return () => window.clearInterval(timer);
  }, [cameraActive, autoScan]);

  function handleTextScan(e: React.FormEvent) {
    e.preventDefault();
    if (!mealPrompt.trim()) {
      setScanError('Enter a meal description or upload a photo to analyze.');
      return;
    }
    void analyzeWithServer({ description: mealPrompt.trim() });
  }

  async function handleConfirmAdd() {
    await addScannedMeal(scanResult, portion);
    setAddedToPlan(true);
  }

  const scaledCalories = Math.round(scanResult.calories * portion);
  const scaledCarbs = Math.round(scanResult.carbs * portion);
  const scaledFat = Math.round(scanResult.fat * portion);
  const scaledProtein = Math.round(scanResult.protein * portion);

  const carbsBarPct = Math.min(100, Math.round((scaledCarbs / 100) * 100));
  const fatBarPct = Math.min(100, Math.round((scaledFat / 50) * 100));
  const proteinBarPct = Math.min(100, Math.round((scaledProtein / 65) * 100));

  return (
    <div className="flex flex-col gap-gutter-lg">
      {/* Contextual Task Header */}
      <header className="flex items-center justify-between gap-gutter-md">
        <button
          type="button"
          onClick={() => onNavigate('today')}
          aria-label="Back to Today"
          className="clay-pill-active inline-flex items-center justify-center w-11 h-11 rounded-full bg-surface-container-lowest text-on-surface transition-transform duration-100 ease-out active:scale-95"
        >
          <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
            arrow_back
          </span>
        </button>

        <h1 className="font-headline text-[18px] leading-[24px] font-bold text-on-surface">
          AI Food Scanner
        </h1>

        <button
          type="button"
          onClick={() => setFlashOn((prev) => !prev)}
          aria-label={flashOn ? 'Turn flash off' : 'Turn flash on'}
          aria-pressed={flashOn}
          className={`clay-pill-active inline-flex items-center justify-center w-11 h-11 rounded-full transition-transform duration-100 ease-out active:scale-95 ${
            flashOn
              ? 'bg-primary text-on-primary'
              : 'bg-surface-container-lowest text-on-surface'
          }`}
        >
          <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
            {flashOn ? 'flash_on' : 'flash_off'}
          </span>
        </button>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
        {/* Camera Viewfinder Pod */}
        <section aria-label="Food camera viewfinder" className="lg:col-span-6 flex flex-col gap-gutter-md">
          <div className="clay-card relative rounded-clay overflow-hidden bg-surface-container-lowest p-gutter-sm">
            <div className="relative rounded-xl overflow-hidden bg-surface-container-low">
              {cameraActive ? (
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className={`w-full h-64 sm:h-72 object-cover ${flashOn ? 'brightness-110' : ''}`}
                />
              ) : (
                <FoodImage
                  imageKey={scanResult.imageKey}
                  customSrc={scanResult.imageUrl}
                  alt={scanResult.foodName}
                  className={`w-full h-64 sm:h-72 object-cover ${flashOn ? 'brightness-110' : ''}`}
                />
              )}

              {/* Detection Pill Overlay */}
              <div className="absolute bottom-3 left-3 right-3 bg-surface-container-lowest rounded-full px-gutter-base py-gutter-sm flex items-center justify-between gap-gutter-sm clay-pill-active">
                <div className="flex items-center gap-gutter-xs min-w-0">
                  <span
                    className="material-symbols-outlined text-[18px] text-secondary shrink-0"
                    style={{ fontVariationSettings: "'FILL' 1" }}
                    aria-hidden="true"
                  >
                    verified
                  </span>
                  <span className="font-body text-[12px] leading-[16px] font-semibold text-on-surface truncate">
                    {scanning ? 'Analyzing meal...' : scanResult.foodName}
                  </span>
                </div>
                <span className="font-mono text-[12px] leading-[16px] font-medium text-secondary shrink-0 tabular-nums">
                  {scanResult.confidence}% match
                </span>
              </div>
            </div>
          </div>

          {/* Camera & AI Upload Controls */}
          <div className="clay-card bg-surface-container-lowest rounded-clay p-gutter-base flex flex-col gap-gutter-sm">
            <div className="grid grid-cols-2 gap-gutter-sm">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                capture="environment"
                onChange={handleFileChange}
                className="hidden"
              />
              <button
                type="button"
                disabled={scanning}
                onClick={() => fileInputRef.current?.click()}
                className="clay-pill-active inline-flex items-center justify-center gap-gutter-xs px-gutter-base py-gutter-sm rounded-md bg-surface-container-low text-on-surface font-body text-[13px] font-semibold min-h-[44px] hover:bg-surface-container transition-colors disabled:opacity-60"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  upload_file
                </span>
                <span>Upload Photo</span>
              </button>

              {cameraActive ? (
                <button
                  type="button"
                  disabled={scanning}
                  onClick={handleCaptureFrame}
                  className="clay-btn-primary inline-flex items-center justify-center gap-gutter-xs px-gutter-base py-gutter-sm rounded-md bg-primary text-on-primary font-body text-[13px] font-semibold min-h-[44px]"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    camera
                  </span>
                  <span>Capture &amp; Scan</span>
                </button>
              ) : (
                <button
                  type="button"
                  disabled={scanning}
                  onClick={() => void toggleCamera()}
                  className="clay-pill-active inline-flex items-center justify-center gap-gutter-xs px-gutter-base py-gutter-sm rounded-md bg-surface-container-low text-primary font-body text-[13px] font-semibold min-h-[44px] hover:bg-surface-container transition-colors disabled:opacity-60"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    videocam
                  </span>
                  <span>Live Camera</span>
                </button>
              )}
            </div>

            {cameraActive && (
              <div className="grid grid-cols-2 gap-gutter-sm">
                <button
                  type="button"
                  aria-pressed={autoScan}
                  onClick={() => setAutoScan((prev) => !prev)}
                  className={`min-h-[44px] px-gutter-base py-gutter-sm rounded-md font-body text-[12px] font-semibold inline-flex items-center justify-center gap-gutter-xs transition-colors ${
                    autoScan
                      ? 'bg-secondary text-on-secondary'
                      : 'clay-pill-active bg-surface-container-low text-secondary hover:bg-surface-container'
                  }`}
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    {autoScan ? 'pause_circle' : 'autorenew'}
                  </span>
                  <span>{autoScan ? 'Live Auto-Scan On' : 'Auto-Scan Live'}</span>
                </button>

                <button
                  type="button"
                  onClick={stopCamera}
                  className="min-h-[44px] px-gutter-base py-gutter-sm rounded-md bg-surface-container-high text-on-surface-variant font-body text-[12px] font-semibold inline-flex items-center justify-center gap-gutter-xs hover:bg-surface-dim transition-colors"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    videocam_off
                  </span>
                  <span>Stop Camera</span>
                </button>
              </div>
            )}

            <form onSubmit={handleTextScan} className="flex items-center gap-gutter-sm">
              <input
                type="text"
                value={mealPrompt}
                onChange={(e) => setMealPrompt(e.target.value)}
                placeholder="Or describe a meal (e.g. Chicken kimchi bowl)"
                className="clay-well flex-1 min-w-0 rounded-md bg-surface-container-high px-gutter-base py-gutter-sm font-body text-[13px] text-on-surface min-h-[44px]"
              />
              <button
                type="submit"
                disabled={scanning}
                className="px-gutter-base py-gutter-sm rounded-md bg-secondary text-on-secondary font-body text-[13px] font-semibold min-h-[44px] whitespace-nowrap shrink-0 disabled:opacity-60"
              >
                {scanning ? 'Scanning...' : 'Analyze'}
              </button>
            </form>

            {scanError && (
              <div
                role="alert"
                className="bg-error-container text-on-error-container rounded-lg px-gutter-base py-gutter-sm flex items-center justify-between gap-gutter-sm"
              >
                <span className="font-body text-[12px] leading-[16px] font-medium">
                  {scanError}
                </span>
                {lastPayload && (
                  <button
                    type="button"
                    disabled={scanning}
                    onClick={() => void analyzeWithServer(lastPayload)}
                    className="px-gutter-md py-1 rounded-full bg-error text-on-error font-body text-[11px] font-semibold whitespace-nowrap shrink-0"
                  >
                    Retry
                  </button>
                )}
              </div>
            )}
          </div>
        </section>

        {/* Scanned Calories, Fat, and Carbs Result Card */}
        <section aria-label="Scanned nutrition breakdown" className="lg:col-span-6">
          <article className="clay-card bg-surface-container-lowest rounded-clay p-gutter-xl flex flex-col gap-gutter-lg">
            <header className="flex items-center justify-between gap-gutter-sm flex-wrap">
              <div className="flex flex-col gap-gutter-xs">
                <span className="font-body text-[12px] leading-[16px] font-semibold tracking-[0.2px] text-on-surface-variant">
                  Detected Nutrition
                </span>
                <div className="flex items-baseline gap-gutter-xs">
                  <span className="font-headline text-[32px] leading-[38px] tracking-[-0.5px] font-extrabold text-primary tabular-nums">
                    {scaledCalories}
                  </span>
                  <span className="font-headline text-[16px] leading-[22px] font-semibold text-on-surface-variant">
                    kcal
                  </span>
                </div>
              </div>

              {/* Portion Multiplier Pills */}
              <div className="clay-well flex items-center gap-gutter-xs p-gutter-xs rounded-full bg-surface-container-high">
                {[0.5, 1.0, 1.5].map((mult) => {
                  const active = portion === mult;
                  return (
                    <button
                      key={mult}
                      type="button"
                      onClick={() => {
                        setPortion(mult);
                        setAddedToPlan(false);
                      }}
                      className={`px-gutter-md py-gutter-xs rounded-full font-mono text-[12px] leading-[16px] font-medium min-h-[36px] transition-all ${
                        active
                          ? 'clay-pill-active bg-surface-container-lowest text-primary'
                          : 'text-on-surface-variant hover:text-on-surface'
                      }`}
                    >
                      {mult.toFixed(1)}x
                    </button>
                  );
                })}
              </div>
            </header>

            <p className="font-body text-[13px] leading-[18px] text-on-surface-variant">
              {scanResult.description}
            </p>

            {/* Carbs, Fat, Protein Progress Rows */}
            <div className="flex flex-col gap-gutter-md">
              <div className="flex flex-col gap-gutter-xs">
                <div className="flex items-center justify-between">
                  <span className="font-body text-[14px] leading-[18px] font-semibold text-on-surface">
                    Carbs
                  </span>
                  <span className="font-mono text-[14px] leading-[20px] font-semibold text-secondary tabular-nums">
                    {scaledCarbs}g
                  </span>
                </div>
                <div className="clay-well w-full h-3 rounded-full bg-surface-container-high overflow-hidden">
                  <div
                    className="h-full rounded-full bg-secondary transition-all duration-300"
                    style={{ width: `${carbsBarPct}%` }}
                  />
                </div>
              </div>

              <div className="flex flex-col gap-gutter-xs">
                <div className="flex items-center justify-between">
                  <span className="font-body text-[14px] leading-[18px] font-semibold text-on-surface">
                    Fat
                  </span>
                  <span className="font-mono text-[14px] leading-[20px] font-semibold text-tertiary tabular-nums">
                    {scaledFat}g
                  </span>
                </div>
                <div className="clay-well w-full h-3 rounded-full bg-surface-container-high overflow-hidden">
                  <div
                    className="h-full rounded-full bg-tertiary transition-all duration-300"
                    style={{ width: `${fatBarPct}%` }}
                  />
                </div>
              </div>

              <div className="flex flex-col gap-gutter-xs">
                <div className="flex items-center justify-between">
                  <span className="font-body text-[14px] leading-[18px] font-semibold text-on-surface">
                    Protein
                  </span>
                  <span className="font-mono text-[14px] leading-[20px] font-semibold text-primary tabular-nums">
                    {scaledProtein}g
                  </span>
                </div>
                <div className="clay-well w-full h-3 rounded-full bg-surface-container-high overflow-hidden">
                  <div
                    className="h-full rounded-full bg-primary transition-all duration-300"
                    style={{ width: `${proteinBarPct}%` }}
                  />
                </div>
              </div>
            </div>

            <footer className="flex flex-col gap-gutter-sm pt-gutter-xs">
              <button
                type="button"
                disabled={scanning || addedToPlan}
                onClick={() => void handleConfirmAdd()}
                className={`w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-xl py-gutter-base rounded-md font-body text-[14px] leading-[18px] font-semibold min-h-[48px] transition-transform duration-100 ease-out active:scale-95 ${
                  addedToPlan
                    ? 'bg-secondary text-on-secondary'
                    : 'clay-btn-primary bg-primary text-on-primary'
                }`}
              >
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                  {addedToPlan ? 'check_circle' : 'add_circle'}
                </span>
                <span>{addedToPlan ? 'Added to Today' : "Add to Today's Plan"}</span>
              </button>

              {addedToPlan && (
                <button
                  type="button"
                  onClick={() => onNavigate('today')}
                  className="w-full py-gutter-sm rounded-md bg-surface-container-low text-primary font-body text-[13px] font-semibold min-h-[40px] hover:bg-surface-container transition-colors"
                >
                  View Updated Today Dashboard
                </button>
              )}
            </footer>
          </article>
        </section>
      </div>
    </div>
  );
}
