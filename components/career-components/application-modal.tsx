"use client";

import { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence, type Variants } from "framer-motion";
import ReCAPTCHA from "react-google-recaptcha";
import { generateLiquidGlassMap } from "@/utils/liquidGlassFilter";
import type { Job } from "@/app/data/jobs-data";

interface ApplicationModalProps {
  job: Job | null;
  onClose: () => void;
}

const overlayVariants: Variants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { duration: 0.3 } },
  exit: { opacity: 0, transition: { duration: 0.25 } },
};

const panelVariants: Variants = {
  hidden: { opacity: 0, scale: 0.94, y: 24 },
  visible: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: { duration: 0.45, ease: "circOut" },
  },
  exit: {
    opacity: 0,
    scale: 0.96,
    y: 12,
    transition: { duration: 0.25, ease: "circIn" },
  },
};

const MAX_FILE_SIZE_MB = 5;
const recaptchaSiteKey = process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY?.trim();

export default function ApplicationModal({ job, onClose }: ApplicationModalProps) {
  const formRef = useRef<HTMLFormElement>(null);
  const [mounted, setMounted] = useState(false);
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [mapUrl, setMapUrl] = useState("");

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (!job || typeof window === "undefined") return;

    const width = Math.round(Math.min(window.innerWidth * 0.9, 672));
    const height = Math.round(Math.min(window.innerHeight * 0.9, 820));
    setMapUrl(generateLiquidGlassMap(width, height, 24, 70, 1));
  }, [job]);

  useEffect(() => {
    document.body.style.overflow = job ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [job]);

  useEffect(() => {
    setStatus("idle");
    setErrorMessage(null);
    setFile(null);
    setToken(null);
  }, [job]);

  if (!mounted || !job) return null;

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const dropped = e.dataTransfer.files?.[0];
    if (dropped) setFile(dropped);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus("sending");
    setErrorMessage(null);

    if (!recaptchaSiteKey) {
      setErrorMessage("reCAPTCHA is not configured. Please add NEXT_PUBLIC_RECAPTCHA_SITE_KEY.");
      setStatus("error");
      return;
    }

    if (!token) {
      setErrorMessage("Please complete the reCAPTCHA challenge.");
      setStatus("error");
      return;
    }

    if (!file) {
      setErrorMessage("Please attach your resume.");
      setStatus("error");
      return;
    }

    if (file.size > MAX_FILE_SIZE_MB * 1024 * 1024) {
      setErrorMessage(`File too large. Max ${MAX_FILE_SIZE_MB}MB allowed.`);
      setStatus("error");
      return;
    }

    try {
      const formData = new FormData(formRef.current!);
      formData.set("position", job.title);
      formData.set("attachment", file);
      formData.append("recaptchaToken", token || "");

      const res = await fetch("/api/join-us", {
        method: "POST",
        body: formData,
      });

      if (res.ok) {
        setStatus("sent");
        formRef.current?.reset();
        setFile(null);
        setToken(null);
      } else {
        let errorText = "Failed to send. Please try again.";
        try {
          const data = await res.json();
          if (data?.error) errorText = data.error;
        } catch {}
        setErrorMessage(errorText);
        setStatus("error");
      }
    } catch (err) {
      console.error("Network error:", err);
      setErrorMessage("Network error. Please check your connection.");
      setStatus("error");
    }
  };

  const modal = (
    <AnimatePresence>
      {job && (
        <motion.div
          key="application-overlay"
          variants={overlayVariants}
          initial="hidden"
          animate="visible"
          exit="exit"
          className="fixed inset-0 z-[100] flex items-center justify-center p-4 md:p-8"
          style={{ background: "rgba(5, 16, 22, 0.7)" }}
          onClick={onClose}
        >
          <svg style={{ display: "none" }} xmlns="http://www.w3.org/2000/svg">
            <defs>
              <filter
                id="lg-application-form"
                x="-5%"
                y="-5%"
                width="110%"
                height="110%"
                colorInterpolationFilters="sRGB"
              >
                {mapUrl && (
                  <feImage
                    href={mapUrl}
                    x="0"
                    y="0"
                    width="100%"
                    height="100%"
                    result="dispMap"
                    preserveAspectRatio="none"
                  />
                )}
                <feDisplacementMap
                  in="SourceGraphic"
                  in2="dispMap"
                  scale="28"
                  xChannelSelector="R"
                  yChannelSelector="G"
                  result="displaced"
                />
                <feComposite in="displaced" in2="SourceGraphic" operator="in" />
              </filter>
            </defs>
          </svg>

          <motion.div
            key="application-panel"
            variants={panelVariants}
            className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto "
            style={{ background: "rgba(5, 16, 22, 0.12)" }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              aria-hidden="true"
              className="absolute inset-0  overflow-hidden pointer-events-none"
              style={{
                zIndex: 0,
                filter: "url(#lg-application-form)",
                backdropFilter: "blur(6px)",
                WebkitBackdropFilter: "blur(6px)",
              }}
            />

            <div
              aria-hidden="true"
              className="absolute inset-0  pointer-events-none"
              style={{
                zIndex: 1,
                border: "1px solid rgba(255, 255, 255, 0.12)",
                boxShadow: `
                  inset 0 1px 0 0 rgba(255, 255, 255, 0.14),
                  inset 1px 0 0 0 rgba(255, 255, 255, 0.08),
                  inset -1px 0 0 0 rgba(255, 255, 255, 0.05),
                  inset 0 -2px 18px 0 rgba(255, 255, 255, 0.04),
                  0 24px 70px rgba(0, 0, 0, 0.32)
                `,
              }}
            />

            <div className="relative z-10 p-6 sm:p-10 md:p-12 text-white">
              <button
                onClick={onClose}
                aria-label="Close application form"
                className="absolute top-4 right-4 sm:top-6 sm:right-6 w-9 h-9 flex items-center justify-center text-white/80 hover:text-white transition-colors"
              >
                <span className="w-6 h-6">&times;</span>
              </button>

              <p className="text-primary text-sm font-semibold tracking-wider uppercase mb-3">
                [Application form]
              </p>
              <h2 className="text-4xl sm:text-5xl font-extrabold uppercase leading-tight mb-8">
                {job.title}
              </h2>

              <form ref={formRef} onSubmit={handleSubmit} encType="multipart/form-data">
                <label htmlFor="fullName" className="block text-sm tracking-wide mb-1">
                  I&apos;M
                </label>
                <input
                  type="text"
                  id="fullName"
                  name="fullName"
                  required
                  placeholder="JOHN SMITH"
                  className="mb-6 p-2 border-b border-white/40 w-full bg-transparent text-white placeholder-white/40 focus:outline-none focus:border-primary transition-colors"
                />

                <div className="flex flex-col md:flex-row md:gap-10">
                  <div className="flex-1">
                    <label htmlFor="email" className="block text-sm tracking-wide mb-1">
                      HERE IS MY EMAIL
                    </label>
                    <input
                      type="email"
                      id="email"
                      name="email"
                      required
                      placeholder="JOHN@EMAIL.COM"
                      className="mb-6 p-2 border-b border-white/40 w-full bg-transparent text-white placeholder-white/40 focus:outline-none focus:border-primary transition-colors"
                    />
                  </div>
                  <div className="flex-1">
                    <label htmlFor="contact" className="block text-sm tracking-wide mb-1">
                      HERE IS MY PHONE NUMBER
                    </label>
                    <input
                      type="tel"
                      id="contact"
                      name="contact"
                      required
                      placeholder="+977 (980) 123 4567"
                      className="mb-6 p-2 border-b border-white/40 w-full bg-transparent text-white placeholder-white/40 focus:outline-none focus:border-primary transition-colors"
                    />
                  </div>
                </div>

                <label htmlFor="coverLetter" className="block text-sm tracking-wide mb-1">
                  MY COVER LETTER
                </label>
                <textarea
                  id="coverLetter"
                  name="coverLetter"
                  rows={2}
                  required
                  placeholder="MY COVER LETTER GOES LIKE............."
                  className="mb-6 p-2 border-b border-white/40 w-full bg-transparent text-white placeholder-white/40 resize-none focus:outline-none focus:border-primary transition-colors"
                />

                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={handleDrop}
                  onClick={() => document.getElementById("attachment")?.click()}
                  className={`mb-6 flex flex-col items-center justify-center gap-1  border-2 border-dashed px-6 py-8 text-center cursor-pointer transition-colors ${
                    isDragging
                      ? "border-primary bg-white/5"
                      : "border-primary/60 hover:border-primary"
                  }`}
                >
                  <p className="text-sm sm:text-base tracking-wide uppercase">
                    {file ? file.name : "Drag & drop or click to upload resume"}
                  </p>
                  <p className="text-xs sm:text-sm text-white/50">
                    Accepted file type <span className="text-primary">.pdf, .docx</span>
                  </p>
                  <input
                    type="file"
                    id="attachment"
                    name="attachment"
                    accept=".pdf,.doc,.docx"
                    className="hidden"
                    onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                  />
                </div>

                {recaptchaSiteKey ? (
                  <ReCAPTCHA
                    sitekey={recaptchaSiteKey}
                    onChange={(t) => setToken(t)}
                    className="mb-6"
                  />
                ) : (
                  <p className="text-red-400 mb-6 text-sm">
                    reCAPTCHA is not configured. Please add NEXT_PUBLIC_RECAPTCHA_SITE_KEY.
                  </p>
                )}

                <button
                  type="submit"
                  disabled={status === "sending" || status === "sent"}
                  className="w-full py-4 rounded-xl bg-primary/20 hover:bg-primary/40 text-white font-semibold uppercase tracking-wide transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {status === "sending"
                    ? "Sending..."
                    : status === "sent"
                      ? "Sent!"
                      : "Send message"}
                </button>

                {status === "error" && (
                  <p className="text-red-400 mt-3 text-sm">{errorMessage}</p>
                )}
                {status === "sent" && (
                  <p className="text-green-400 mt-3 text-sm">
                    Application submitted successfully!
                  </p>
                )}
              </form>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );

  return createPortal(modal, document.body);
}
