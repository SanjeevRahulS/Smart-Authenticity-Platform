"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { MESSAGES } from "@/lib/messages";

const SCAN_REGION_ID = "qr-reader-region";

function extractVerificationToken(decodedText: string): string | null {
  let raw = decodedText.trim();
  if (!raw) return null;

  const marker = "/v/";
  const markerIndex = raw.indexOf(marker);
  if (markerIndex !== -1) {
    raw = raw.slice(markerIndex + marker.length);
  }
  raw = raw.split(/[?#]/, 1)[0].replace(/\/+$/, "");

  try {
    raw = decodeURIComponent(raw);
  } catch {
    // Use raw string if not percent-encoded
  }

  return raw.length > 0 ? raw : null;
}

type ScannerInstance = {
  isScanning?: boolean;
  stop: () => Promise<void>;
  clear: () => void;
};

export function QrScannerClient() {
  const router = useRouter();
  const scannerRef = useRef<ScannerInstance | null>(null);
  const navigatingRef = useRef(false);

  const [phase, setPhase] = useState<
    "idle" | "starting" | "scanning" | "error" | "redirecting"
  >("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const stopScanner = useCallback(async () => {
    const instance = scannerRef.current;
    scannerRef.current = null;
    if (!instance) return;
    try {
      if (instance.isScanning) {
        await instance.stop();
      }
    } catch {
      // Ignore stop errors during teardown
    }
    try {
      instance.clear();
    } catch {
      // Ignore clear errors
    }
  }, []);

  const startScanner = useCallback(async () => {
    navigatingRef.current = false;
    setErrorMessage(null);
    setPhase("starting");

    await stopScanner();

    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices ||
      !navigator.mediaDevices.getUserMedia
    ) {
      setPhase("error");
      setErrorMessage(MESSAGES.scan.cameraUnavailable);
      return;
    }

    try {
      const { Html5Qrcode, Html5QrcodeSupportedFormats } = await import("html5-qrcode");
      const cameras = await Html5Qrcode.getCameras();
      if (!cameras || cameras.length === 0) {
        setPhase("error");
        setErrorMessage(MESSAGES.scan.cameraUnavailable);
        return;
      }

      const scanner = new Html5Qrcode(SCAN_REGION_ID, {
        verbose: false,
        useBarCodeDetectorIfSupported: true,
        formatsToSupport: [
          Html5QrcodeSupportedFormats.QR_CODE,
          Html5QrcodeSupportedFormats.EAN_13,
          Html5QrcodeSupportedFormats.EAN_8,
          Html5QrcodeSupportedFormats.UPC_A,
          Html5QrcodeSupportedFormats.UPC_E,
          Html5QrcodeSupportedFormats.CODE_128,
          Html5QrcodeSupportedFormats.CODE_39,
          Html5QrcodeSupportedFormats.ITF,
        ],
      });
      scannerRef.current = scanner;

      await scanner.start(
        { facingMode: "environment" },
        {
          fps: 10,
          qrbox: (width, height) => ({
            width: Math.floor(width * 0.92),
            height: Math.floor(height * 0.55),
          }),
        },
        async (decodedText) => {
          if (navigatingRef.current) return;
          const token = extractVerificationToken(decodedText);
          if (!token) {
            setErrorMessage(MESSAGES.scan.unrecognizedCode);
            return;
          }
          navigatingRef.current = true;
          setPhase("redirecting");
          await stopScanner();
          router.push(`/v/${encodeURIComponent(token)}`);
        },
        () => {
          // Per-frame decode misses are expected while aiming
        }
      );

      setPhase("scanning");
    } catch (err) {
      await stopScanner();
      setPhase("error");
      const name = err instanceof Error ? err.name : "";
      const text = err instanceof Error ? err.message.toLowerCase() : String(err).toLowerCase();
      if (
        name === "NotAllowedError" ||
        name === "PermissionDeniedError" ||
        text.includes("permission") ||
        text.includes("notallowed")
      ) {
        setErrorMessage(MESSAGES.scan.permissionDenied);
      } else {
        setErrorMessage(MESSAGES.scan.cameraUnavailable);
      }
    }
  }, [router, stopScanner]);

  useEffect(() => {
    void startScanner();
    return () => {
      void stopScanner();
    };
  }, [startScanner, stopScanner]);

  return (
    <div className="space-y-5">
      <div aria-live="polite" className="text-sm font-medium text-slate-800">
        {phase === "starting" && MESSAGES.scan.startingCamera}
        {phase === "scanning" && MESSAGES.scan.scanningActive}
        {phase === "redirecting" && MESSAGES.scan.detectedRedirect}
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="rounded-lg border-2 border-amber-700 bg-amber-50 p-4 text-amber-950 space-y-3"
        >
          <p className="font-medium">{errorMessage}</p>
          <Link
            href="/check"
            className="min-h-[44px] px-4 py-2 inline-flex items-center justify-center rounded-md bg-blue-700 text-white font-semibold hover:bg-blue-800"
          >
            {MESSAGES.scan.manualFallbackLink}
          </Link>
        </div>
      )}

      <div
        id={SCAN_REGION_ID}
        aria-label={MESSAGES.scan.cameraRegionLabel}
        className="w-full min-h-[260px] rounded-lg border border-slate-300 bg-white overflow-hidden"
      />

      <div className="flex flex-wrap gap-3">
        {phase === "scanning" || phase === "starting" ? (
          <button
            type="button"
            onClick={() => {
              void stopScanner();
              setPhase("idle");
            }}
            className="min-h-[44px] px-4 py-2 rounded-md border border-slate-400 bg-white text-slate-900 font-semibold hover:bg-slate-100"
          >
            {MESSAGES.scan.stopCamera}
          </button>
        ) : (
          <button
            type="button"
            onClick={() => void startScanner()}
            className="min-h-[44px] px-4 py-2 rounded-md bg-blue-700 text-white font-semibold hover:bg-blue-800"
          >
            {MESSAGES.scan.startCamera}
          </button>
        )}
      </div>

      <div className="rounded-lg border border-slate-300 bg-white p-4 space-y-2">
        <p className="text-sm text-slate-700">
          {MESSAGES.scan.manualFallbackPrompt}
        </p>
        <Link
          href="/check"
          className="min-h-[44px] px-4 py-2 inline-flex items-center justify-center rounded-md border border-slate-400 bg-white text-slate-900 font-semibold hover:bg-slate-100"
        >
          {MESSAGES.scan.manualFallbackLink}
        </Link>
      </div>
    </div>
  );
}
