"use client";

import ReCAPTCHA from "react-google-recaptcha";
import { useEffect, useRef, useState } from "react";

const MAX_FILE_SIZE_MB = 10;
const ACCEPTED_TYPES = ".pdf,.doc,.docx,.zip,.rar";

export default function PortfolioConsultationSection() {
    const formRef = useRef<HTMLFormElement>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">(
        "idle"
    );
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const [successMessage, setSuccessMessage] = useState<string | null>(null);
    const [token, setToken] = useState<string | null>(null);
    const [fileName, setFileName] = useState<string | null>(null);
    const [isDragging, setIsDragging] = useState(false);
    const [nepalTime, setNepalTime] = useState("");

    useEffect(() => {
        const formatNepalTime = () =>
            new Intl.DateTimeFormat("en-US", {
                timeZone: "Asia/Kathmandu",
                hour: "numeric",
                minute: "2-digit",
                hour12: true,
            }).format(new Date());

        setNepalTime(formatNepalTime());
        const intervalId = setInterval(
            () => setNepalTime(formatNepalTime()),
            1000
        );
        return () => clearInterval(intervalId);
    }, []);

    const applyFile = (file: File | null) => {
        if (!file) {
            setFileName(null);
            return;
        }
        if (file.size > MAX_FILE_SIZE_MB * 1024 * 1024) {
            setErrorMessage(`File too large. Max ${MAX_FILE_SIZE_MB}MB allowed.`);
            setStatus("error");
            return;
        }
        setFileName(file.name);
    };

    const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        applyFile(e.target.files?.[0] ?? null);
    };

    const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        setIsDragging(false);
        const file = e.dataTransfer.files?.[0] ?? null;
        if (file && fileInputRef.current) {
            const dt = new DataTransfer();
            dt.items.add(file);
            fileInputRef.current.files = dt.files;
        }
        applyFile(file);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setStatus("sending");
        setErrorMessage(null);
        setSuccessMessage(null);

        try {
            const formData = new FormData(formRef.current!);
            const file = formData.get("attachment") as File | null;

            if (file && file.size > MAX_FILE_SIZE_MB * 1024 * 1024) {
                setErrorMessage(
                    `File too large. Max ${MAX_FILE_SIZE_MB}MB allowed.`
                );
                setStatus("error");
                return;
            }

            formData.append("recaptchaToken", token || "");

            const res = await fetch("/api/message", {
                method: "POST",
                body: formData,
            });

            if (res.ok) {
                setStatus("sent");
                setSuccessMessage(
                    "Your message has been sent! We will get back to you soon."
                );
                formRef.current?.reset();
                setToken(null);
                setFileName(null);
            } else {
                let errorText = "Failed to send. Please try again.";
                try {
                    const data = await res.json();
                    if (data?.error) errorText = data.error;
                } catch {
                    // ignore
                }
                setErrorMessage(errorText);
                setStatus("error");
            }
        } catch {
            setErrorMessage("Network error. Please check your connection.");
            setStatus("error");
        }
    };

    return (
        <section
            id="consultation"
            aria-labelledby="consultation-heading"
            className="text-white"
        >
            <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20 lg:py-28 max-w-screen-3xl">
                <p className="text-primary text-xs sm:text-sm font-semibold tracking-[0.12em] uppercase mb-8 sm:mb-10">
                    [ BE WITH US ]
                </p>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16 xl:gap-20">
                    <div>
                        <h2
                            id="consultation-heading"
                            className="text-4xl sm:text-5xl md:text-6xl lg:text-[3.5rem] xl:text-[4rem] font-bold leading-[1.05]"
                        >
                            <span className="text-white">Book a free </span>
                            <span className="text-primary">Consultation.</span>
                        </h2>

                        <div className="mt-10 sm:mt-12 space-y-8">
                            <div>
                                <p className="text-primary text-xs sm:text-sm font-semibold tracking-[0.12em] uppercase">
                                    VISIT US
                                </p>
                                <p className="text-white text-base sm:text-lg mt-2">
                                    Mahalaxmisthan, Lalitpur
                                </p>
                            </div>
                            <div>
                                <p className="text-primary text-xs sm:text-sm font-semibold tracking-[0.12em] uppercase">
                                    CALL US
                                </p>
                                <p className="text-white text-base sm:text-lg mt-2">
                                    +977 9861292675
                                </p>
                            </div>
                            <div>
                                <p className="text-primary text-xs sm:text-sm font-semibold tracking-[0.12em] uppercase">
                                    EMAIL
                                </p>
                                <p className="text-white text-base sm:text-lg mt-2">
                                    info@griffitystudios.com
                                </p>
                            </div>
                            <div>
                                <p className="text-primary text-xs sm:text-sm font-semibold tracking-[0.12em] uppercase">
                                    LOCAL TIME
                                </p>
                                <p className="text-white text-base sm:text-lg mt-2 font-bold">
                                    {nepalTime}
                                </p>
                            </div>
                        </div>
                    </div>

                    <form
                        ref={formRef}
                        onSubmit={handleSubmit}
                        encType="multipart/form-data"
                        className="text-white font-light"
                    >
                        <label
                            htmlFor="fullName"
                            className="block text-primary text-xs sm:text-sm font-semibold tracking-[0.12em] uppercase mb-3"
                        >
                            I&apos;M
                        </label>
                        <input
                            type="text"
                            id="fullName"
                            name="fullName"
                            required
                            className="mb-8 pb-3 border-b border-primary/60 focus:border-primary outline-none transition-colors w-full bg-transparent text-white placeholder-white/40 text-sm sm:text-base"
                            placeholder="JOHN SMITH"
                        />

                        <label
                            htmlFor="email"
                            className="block text-primary text-xs sm:text-sm font-semibold tracking-[0.12em] uppercase mb-3"
                        >
                            HERE IS MY EMAIL
                        </label>
                        <input
                            type="email"
                            id="email"
                            name="email"
                            required
                            className="mb-8 pb-3 border-b border-primary/60 focus:border-primary outline-none transition-colors w-full bg-transparent text-white placeholder-white/40 text-sm sm:text-base"
                            placeholder="JOHN@EMAIL.COM"
                        />

                        <label
                            htmlFor="contact"
                            className="block text-primary text-xs sm:text-sm font-semibold tracking-[0.12em] uppercase mb-3"
                        >
                            HERE IS MY PHONE NUMBER?
                        </label>
                        <input
                            type="tel"
                            id="contact"
                            name="contact"
                            required
                            className="mb-8 pb-3 border-b border-primary/60 focus:border-primary outline-none transition-colors w-full bg-transparent text-white placeholder-white/40 text-sm sm:text-base"
                            placeholder="+977 (986) 123 4567"
                        />

                        <label
                            htmlFor="message"
                            className="block text-primary text-xs sm:text-sm font-semibold tracking-[0.12em] uppercase mb-3"
                        >
                            MY COVER LETTER
                        </label>
                        <textarea
                            id="message"
                            name="message"
                            rows={4}
                            required
                            className="mb-8 pb-3 border-b border-primary/60 focus:border-primary outline-none transition-colors w-full bg-transparent text-white resize-none placeholder-white/40 text-sm sm:text-base"
                            placeholder="MY COVER LETTER LOOKS LIKE........"
                        />

                        <div
                            onClick={() => fileInputRef.current?.click()}
                            onDragOver={(e) => {
                                e.preventDefault();
                                setIsDragging(true);
                            }}
                            onDragLeave={() => setIsDragging(false)}
                            onDrop={handleDrop}
                            className={`cursor-pointer border border-dashed transition-colors px-6 py-10 text-center mb-8 ${
                                isDragging
                                    ? "border-primary bg-white/5"
                                    : "border-primary/50 hover:bg-white/5"
                            }`}
                        >
                            <p className="text-sm sm:text-base font-medium text-white uppercase tracking-wide">
                                {fileName
                                    ? fileName
                                    : "DRAG & DROP OR CLICK TO UPLOAD"}
                            </p>
                            <p className="text-xs sm:text-sm text-white/60 mt-2 tracking-wide uppercase">
                                YOUR PORTFOLIO (MAX {MAX_FILE_SIZE_MB}MB)
                            </p>
                            <input
                                ref={fileInputRef}
                                type="file"
                                id="attachment"
                                name="attachment"
                                accept={ACCEPTED_TYPES}
                                onChange={handleFileInputChange}
                                className="hidden"
                            />
                        </div>

                        <button
                            type="submit"
                            disabled={status === "sending" || status === "sent"}
                            className="w-full rounded-xl px-6 py-4 sm:py-5 text-sm sm:text-base font-bold tracking-[0.12em] uppercase text-white bg-primary/30 backdrop-blur-md border border-primary/35 shadow-[0_4px_24px_rgba(0,0,0,0.25)] hover:bg-primary/20 active:bg-primary/25 transition-colors duration-200 disabled:opacity-60 disabled:cursor-not-allowed"
                        >
                            {status === "sending"
                                ? "Sending..."
                                : status === "sent"
                                  ? "Sent!"
                                  : "SEND MESSAGE"}
                        </button>

                        <ReCAPTCHA
                            sitekey={
                                process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY ?? ""
                            }
                            onChange={(t) => setToken(t)}
                            className="mt-6"
                        />

                        {successMessage && (
                            <p className="text-green-400 mt-4">{successMessage}</p>
                        )}
                        {errorMessage && (
                            <p className="text-red-400 mt-4">{errorMessage}</p>
                        )}
                    </form>
                </div>
            </div>
        </section>
    );
}
