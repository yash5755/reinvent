"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { Html5Qrcode, Html5QrcodeCameraScanConfig, Html5QrcodeScannerState, Html5QrcodeSupportedFormats } from "html5-qrcode";
import { toast } from "sonner";
import AttendeeCheckInResult, { CheckInResultData } from "./AttendeeCheckInResult";
import { api, ApiError } from "@/lib/api";

interface QrScannerProps {
  onScanCompleted?: (result: CheckInResultData) => void;
  staffEmail?: string;
  /** Which check-in point this scan counts for (Event check-in, Swag, ...). */
  checkpointId: string;
}

type CameraDevice = {
  id: string;
  label: string;
};

// Subtle Web Audio beep for instant staff feedback on scan
function playBeep(type: "success" | "warning" | "error") {
  try {
    const ctx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);

    if (type === "success") {
      osc.frequency.setValueAtTime(587.33, ctx.currentTime); // D5
      osc.frequency.setValueAtTime(880, ctx.currentTime + 0.1); // A5
      gain.gain.setValueAtTime(0.15, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.25);
      osc.start();
      osc.stop(ctx.currentTime + 0.25);
    } else if (type === "warning") {
      osc.frequency.setValueAtTime(440, ctx.currentTime);
      osc.frequency.setValueAtTime(349.23, ctx.currentTime + 0.1);
      gain.gain.setValueAtTime(0.2, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.3);
      osc.start();
      osc.stop(ctx.currentTime + 0.3);
    } else {
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(220, ctx.currentTime);
      gain.gain.setValueAtTime(0.2, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
      osc.start();
      osc.stop(ctx.currentTime + 0.35);
    }
  } catch {
    // Ignore audio context errors if browser policy prevents audio
  }
}

export default function QrScanner({ onScanCompleted, checkpointId }: QrScannerProps) {
  const [isScanning, setIsScanning] = useState(false);
  const [cameras, setCameras] = useState<CameraDevice[]>([]);
  const [selectedCameraId, setSelectedCameraId] = useState<string>("");
  const [processing, setProcessing] = useState(false);
  const [scanResult, setScanResult] = useState<CheckInResultData | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [permissionDenied, setPermissionDenied] = useState(false);
  const [manualInput, setManualInput] = useState("");
  const [manualBusy, setManualBusy] = useState(false);

  const scannerRef = useRef<Html5Qrcode | null>(null);
  const isStoppingRef = useRef(false);
  const isProcessingRef = useRef(false);
  const lastScannedPayloadRef = useRef<string | null>(null);
  const readerElementId = "qr-reader-viewport";

  const [starting, setStarting] = useState(false);
  const [torchSupported, setTorchSupported] = useState(false);
  const [torchOn, setTorchOn] = useState(false);
  const startingRef = useRef(false);

  // Build the scanner once: QR codes only (much less work per frame) and the phone's
  // native BarcodeDetector when available (runs off the main thread on Android Chrome).
  const getScanner = useCallback(() => {
    if (!scannerRef.current) {
      scannerRef.current = new Html5Qrcode(readerElementId, {
        verbose: false,
        formatsToSupport: [Html5QrcodeSupportedFormats.QR_CODE],
        experimentalFeatures: { useBarCodeDetectorIfSupported: true },
      });
    }
    return scannerRef.current;
  }, []);

  const scannerState = () => {
    try { return scannerRef.current?.getState() ?? Html5QrcodeScannerState.NOT_STARTED; } catch { return Html5QrcodeScannerState.NOT_STARTED; }
  };

  // Lists cameras WITHOUT opening a second camera stream (that is what froze phones before).
  const refreshCameraList = useCallback(async () => {
    try {
      const devices = (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === "videoinput");
      setCameras(devices.map((d, i) => ({ id: d.deviceId, label: d.label || `Camera ${i + 1}` })));
    } catch { /* ignore */ }
  }, []);

  // Safe camera stop routine
  const stopCamera = useCallback(async () => {
    if (isStoppingRef.current) return;
    isStoppingRef.current = true;
    try {
      const s = scannerState();
      if (scannerRef.current && (s === Html5QrcodeScannerState.SCANNING || s === Html5QrcodeScannerState.PAUSED)) {
        await scannerRef.current.stop();
      }
    } catch {
      // Ignore if already stopped
    } finally {
      setIsScanning(false);
      setTorchOn(false);
      setTorchSupported(false);
      isStoppingRef.current = false;
    }
  }, []);

  // Freeze the video while a scan is being verified, instead of turning the camera off and on.
  const pauseCamera = useCallback(() => {
    try {
      if (scannerState() === Html5QrcodeScannerState.SCANNING) scannerRef.current?.pause(true);
    } catch { /* ignore */ }
  }, []);

  // Stop the camera when the phone screen turns off or the tab is hidden; release it on unmount.
  useEffect(() => {
    const onHide = () => { if (document.hidden) stopCamera(); };
    document.addEventListener("visibilitychange", onHide);
    return () => {
      document.removeEventListener("visibilitychange", onHide);
      const sc = scannerRef.current;
      if (sc) {
        const s = scannerState();
        const stop = s === Html5QrcodeScannerState.SCANNING || s === Html5QrcodeScannerState.PAUSED ? sc.stop() : Promise.resolve();
        stop.catch(() => {}).finally(() => { try { sc.clear(); } catch { /* ignore */ } });
      }
    };
  }, [stopCamera]);

  // Core check-in handler: POST /api/staff/checkin (atomic on the server)
  const processQrPayload = useCallback(
    async (rawPayload: string) => {
      if (isProcessingRef.current) return;
      isProcessingRef.current = true;
      setProcessing(true);

      // Freeze the camera while verifying (no off/on cycle, which hangs some phones)
      pauseCamera();

      try {
        const payload = rawPayload.trim();
        lastScannedPayloadRef.current = payload;

        let data: CheckInResultData | null = null;
        let error: ApiError | Error | null = null;
        try {
          data = await api<CheckInResultData>("/staff/checkin", { method: "POST", body: { payload, checkpoint_id: checkpointId } });
        } catch (e) {
          error = e instanceof Error ? e : new Error("Check-in failed");
        }

        if (error) {
          playBeep("error");
          const errorResult: CheckInResultData = {
            success: false,
            result: "error",
            message: error.message || "Failed to communicate with check-in service",
            failure_reason: error.message,
          };
          setScanResult(errorResult);
          onScanCompleted?.(errorResult);
          toast.error("Check-in error: " + error.message);
          return;
        }

        const res = data as CheckInResultData;
        setScanResult(res);
        onScanCompleted?.(res);

        if (res.result === "checked_in") {
          playBeep("success");
          toast.success(`✓ Checked in: ${res.attendee?.full_name || "Attendee"}`);
        } else if (res.result === "duplicate") {
          playBeep("warning");
          toast.warning("Duplicate scan: Already checked in");
        } else if (res.result === "not_approved") {
          playBeep("warning");
          toast.error("Application not approved");
        } else {
          playBeep("error");
          toast.error("Invalid QR Code — check-in denied");
        }
      } catch (err: unknown) {
        playBeep("error");
        const msg = err instanceof Error ? err.message : "Unexpected check-in error";
        const errorResult: CheckInResultData = {
          success: false,
          result: "error",
          message: msg,
        };
        setScanResult(errorResult);
        onScanCompleted?.(errorResult);
        toast.error(msg);
      } finally {
        setProcessing(false);
        isProcessingRef.current = false;
      }
    },
    [pauseCamera, onScanCompleted, checkpointId]
  );

  // Start Camera (guarded so double taps never open two camera streams)
  const startCamera = async (cameraId: string = selectedCameraId) => {
    if (startingRef.current) return;
    startingRef.current = true;
    setStarting(true);
    setCameraError(null);
    setPermissionDenied(false);
    setScanResult(null);

    try {
      const scanner = getScanner();
      const s = scannerState();
      if (s === Html5QrcodeScannerState.PAUSED) {
        scanner.resume();
        setIsScanning(true);
        return;
      }
      if (s === Html5QrcodeScannerState.SCANNING) await scanner.stop();

      const config: Html5QrcodeCameraScanConfig = {
        fps: 10,
        // Scan box scales with the screen instead of a fixed 250px square.
        qrbox: (w: number, h: number) => {
          const size = Math.max(160, Math.floor(Math.min(w, h) * 0.7));
          return { width: size, height: size };
        },
        disableFlip: true,
        // Moderate resolution: sharp enough for a phone screen QR, light enough for low-end phones.
        videoConstraints: cameraId
          ? { deviceId: { exact: cameraId }, width: { ideal: 1280 }, height: { ideal: 720 } }
          : { facingMode: { ideal: "environment" }, width: { ideal: 1280 }, height: { ideal: 720 } },
      };

      await scanner.start(
        { facingMode: "environment" }, // ignored because videoConstraints is set
        config,
        (decodedText) => { processQrPayload(decodedText); },
        () => { /* no QR in this frame */ }
      );
      setIsScanning(true);

      // Labels and the torch are only available after the camera is running.
      refreshCameraList();
      try {
        const torch = scanner.getRunningTrackCameraCapabilities().torchFeature();
        setTorchSupported(torch.isSupported());
      } catch { setTorchSupported(false); }
    } catch (err: unknown) {
      const errStr = String(err);
      if (errStr.includes("NotAllowedError") || errStr.includes("Permission denied")) {
        setPermissionDenied(true);
        setCameraError("Camera permission denied. Please allow camera access in your browser settings.");
      } else if (errStr.includes("NotFoundError") || errStr.includes("no camera") || errStr.includes("OverconstrainedError")) {
        setCameraError("This camera could not be opened. Try another camera from the list, or use manual ID entry below.");
      } else if (errStr.includes("NotReadableError") || errStr.includes("Could not start video source")) {
        setCameraError("The camera is busy in another app or tab. Close other apps using the camera and try again.");
      } else {
        setCameraError("Failed to start the camera: " + errStr);
      }
      setIsScanning(false);
    } finally {
      startingRef.current = false;
      setStarting(false);
    }
  };

  async function switchCamera(id: string) {
    setSelectedCameraId(id);
    await stopCamera();
    await startCamera(id); // pass the new id directly (state is not updated yet)
  }

  async function toggleTorch() {
    try {
      const torch = scannerRef.current?.getRunningTrackCameraCapabilities().torchFeature();
      if (!torch?.isSupported()) return;
      await torch.apply(!torchOn);
      setTorchOn(!torchOn);
    } catch { toast.error("Flashlight is not available on this camera."); }
  }

  // Continue scanning next attendee: resume the paused camera (no restart).
  const handleScanNext = () => {
    setScanResult(null);
    lastScannedPayloadRef.current = null;
    startCamera();
  };

  // Fallback: Scan from image file
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setProcessing(true);
      await stopCamera(); // a file scan cannot run while the camera is open
      const decodedText = await getScanner().scanFile(file, false);
      toast.success("QR code detected from image!");
      await processQrPayload(decodedText);
    } catch {
      toast.error("No valid QR code could be found in the uploaded image.");
    } finally {
      setProcessing(false);
      e.target.value = "";
    }
  };

  // Fallback: Manual Attendee ID entry
  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const id = manualInput.trim();
    if (!id) return;
    setManualBusy(true);
    await processQrPayload(id);
    setManualBusy(false);
    setManualInput("");
  };

  return (
    <div className="flex flex-col items-center space-y-6 w-full">
      {/* Result Display: Shown when an attendee check-in has been processed */}
      {scanResult && (
        <AttendeeCheckInResult
          data={scanResult}
          onScanNext={handleScanNext}
          onRetry={
            scanResult.result === "error" && lastScannedPayloadRef.current
              ? () => processQrPayload(lastScannedPayloadRef.current!)
              : undefined
          }
        />
      )}

      {/* Scanner Card: Keep DOM structure stable using hidden to prevent React DOM reconciliation race conditions */}
      <div className={`w-full max-w-xl space-y-6 ${scanResult ? "hidden" : "block"}`}>
        <div className="relative overflow-hidden rounded-2xl border border-line bg-panel p-5 shadow-2xl sm:p-7">
          {/* Ambient subtle glow */}
          <div className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-accent/10 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-16 -left-16 h-48 w-48 rounded-full bg-gold-600/10 blur-3xl" />

          <div className="relative flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
            <div>
              <h2 className="text-xl font-bold text-white flex items-center gap-2">
                <span>📷</span> Event Check-In Scanner
              </h2>
              <p className="mt-0.5 text-xs text-slate-400">
                Scan attendee QR pass or enter Attendee ID to verify entry
              </p>
            </div>

            {/* Camera status badge */}
            <div className="flex items-center gap-2">
              <span
                className={`flex h-2.5 w-2.5 rounded-full ${
                  isScanning ? "bg-green-400 animate-pulse" : processing ? "bg-amber-400 animate-spin" : "bg-slate-600"
                }`}
              />
              <span className="text-xs font-medium text-slate-300">
                {isScanning ? "Camera Live" : processing ? "Verifying..." : "Scanner Ready"}
              </span>
            </div>
          </div>

          {/* Video Viewport Area */}
          <div className="relative mt-5">
            <div className="relative overflow-hidden rounded-xl border-2 border-dashed border-white/20 bg-black/80 aspect-square max-h-[360px] w-full flex items-center justify-center">
              {/* IMPORTANT: #qr-reader-viewport must remain completely empty in React JSX.
                  React manages NO child nodes inside it to prevent NotFoundError: removeChild conflicts. */}
              <div id={readerElementId} className="w-full h-full flex items-center justify-center overflow-hidden" />

              {/* Sibling overlay placeholder when camera is not running */}
              {starting && (
                <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-black/85">
                  <div className="h-10 w-10 animate-spin rounded-full border-4 border-accent border-t-transparent" />
                  <p className="mt-3 text-sm font-bold text-white">Starting camera...</p>
                </div>
              )}

              {!isScanning && !processing && !starting && (
                <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-black/80 p-6 text-center">
                  <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white/5 ring-1 ring-white/15 text-3xl">
                    📷
                  </div>
                  <p className="mt-4 text-sm font-semibold text-white">Camera is currently paused</p>
                  <p className="mt-1 text-xs text-slate-400 max-w-xs">
                    Click below to activate your webcam or mobile camera
                  </p>
                  <button
                    type="button"
                    onClick={() => startCamera()}
                    className="mt-5 inline-flex items-center gap-2 rounded-xl bg-accent px-6 py-2.5 text-sm font-bold text-white shadow-lg transition hover:brightness-110 active:scale-95"
                  >
                    ▶ Start Scanner
                  </button>
                </div>
              )}

              {/* Sibling processing overlay */}
              {processing && (
                <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-black/85 backdrop-blur-sm">
                  <div className="h-10 w-10 animate-spin rounded-full border-4 border-accent border-t-transparent" />
                  <p className="mt-3 text-sm font-bold text-white">Verifying attendee...</p>
                  <p className="mt-1 text-xs text-slate-400">Validating pass & checking concurrency rules</p>
                </div>
              )}
            </div>
          </div>

          {/* Camera Controls & Device Picker */}
          {isScanning && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={stopCamera}
                className="rounded-lg border border-red-500/40 bg-red-500/10 px-4 py-2 text-xs font-semibold text-red-300 transition hover:bg-red-500/20"
              >
                ⏹ Stop Camera
              </button>

              {torchSupported && (
                <button
                  type="button"
                  onClick={toggleTorch}
                  className={`rounded-lg border px-4 py-2 text-xs font-semibold transition ${torchOn ? "border-gold-400 bg-gold-400 text-black" : "border-white/20 bg-white/5 text-slate-200 hover:bg-white/10"}`}
                >
                  🔦 {torchOn ? "Flash on" : "Flash"}
                </button>
              )}

              {cameras.length > 1 && (
                <div className="flex items-center gap-2">
                  <span className="text-xs text-slate-400">Switch Camera:</span>
                  <select
                    className="max-w-[11rem] rounded-lg border border-line bg-ink px-2.5 py-1.5 text-[16px] text-white outline-none focus:border-accent sm:text-xs"
                    value={selectedCameraId}
                    disabled={starting}
                    onChange={(e) => switchCamera(e.target.value)}
                  >
                    {cameras.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          )}

          {/* Errors / Permission Guidance */}
          {cameraError && (
            <div className="mt-4 rounded-xl border border-red-500/40 bg-red-500/15 p-4 text-xs text-red-200">
              <p className="font-semibold text-white">Camera Notice</p>
              <p className="mt-1 text-red-300">{cameraError}</p>
              {permissionDenied && (
                <p className="mt-2 text-[11px] text-slate-300">
                  💡 If you previously denied permission, click the camera/lock icon in your browser address bar to reset permissions, then refresh.
                </p>
              )}
            </div>
          )}

          {/* Fallbacks section */}
          <div className="mt-6 border-t border-white/10 pt-5 space-y-4">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span className="font-semibold uppercase tracking-wider text-slate-300">
                Alternative Input Options
              </span>
              <span>For desk assistance</span>
            </div>

            {/* Manual ID Input */}
            <form onSubmit={handleManualSubmit} className="flex gap-2">
              <input
                type="text"
                placeholder="Enter Attendee ID (e.g. REIM-XXXXXXXX)"
                value={manualInput}
                onChange={(e) => setManualInput(e.target.value)}
                className="flex-1 rounded-xl border border-line bg-ink px-3.5 py-2.5 font-mono text-xs uppercase text-white placeholder:normal-case placeholder:text-slate-500 outline-none focus:border-accent"
              />
              <button
                type="submit"
                disabled={manualBusy || !manualInput.trim()}
                className="rounded-xl bg-white/10 px-4 py-2 text-xs font-semibold text-white transition hover:bg-white/20 disabled:opacity-40"
              >
                {manualBusy ? "Checking..." : "Verify ID"}
              </button>
            </form>

            {/* Image file scan */}
            <div className="flex items-center justify-between gap-3 rounded-xl border border-line/60 bg-white/5 p-3 text-xs">
              <div>
                <p className="font-medium text-slate-200">Scan QR from Image File</p>
                <p className="text-[11px] text-slate-400">Upload screenshot or photo of an attendee pass</p>
              </div>
              <label className="cursor-pointer rounded-lg border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-white/20">
                Browse Image
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </label>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
