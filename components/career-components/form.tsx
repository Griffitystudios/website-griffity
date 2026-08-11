"use client";

import React, { useRef, useState } from "react";
import { jobs } from "@/app/data/jobs-data";
import ReCAPTCHA from "react-google-recaptcha";

const recaptchaSiteKey = process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY?.trim();

const JobForm = () => {
  const formRef = useRef<HTMLFormElement>(null);
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [token, setToken] = useState<string | null>(null); // ✅ reCAPTCHA token
  const MAX_FILE_SIZE_MB = 5;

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

    try {
      const formData = new FormData(formRef.current!);

      // ✅ File size validation
      const file = formData.get("attachment") as File | null;
      if (file && file.size > MAX_FILE_SIZE_MB * 1024 * 1024) {
        setErrorMessage(`File too large. Max ${MAX_FILE_SIZE_MB}MB allowed.`);
        setStatus("error");
        return;
      }

      // ✅ Append reCAPTCHA token
      formData.append("recaptchaToken", token || "");

      const res = await fetch("/api/join-us", {
        method: "POST",
        body: formData,
      });

      if (res.ok) {
        setStatus("sent");
        formRef.current?.reset(); // clear form
        setToken(null); // reset captcha
      } else {
        let errorText = "Failed to send. Please try again.";
        try {
          const data = await res.json();
          if (data?.error) errorText = data.error;
        } catch {
          // fallback if response is not JSON
        }
        setErrorMessage(errorText);
        setStatus("error");
      }
    } catch (err: any) {
      console.error("Network error:", err);
      setErrorMessage("Network error. Please check your connection.");
      setStatus("error");
    }
  };
  return (
    <section
      id="career-form"
      className="relative max-w-screen-3xl mx-auto bg-cover mt-24 px-4 sm:px-6 md:px-8 lg:px-12 xl:px-14 py-6 sm:py-8 md:py-10 bg-center bg-no-repeat join-us"
    >
      {/* <section
      id="career"
      className="relative max-w-screen-3xl mx-auto bg-[#081C26] bg-[url('/images/img-join-us.jpg')] bg-cover bg-center bg-no-repeat join-us"
    > */}
      {/* <motion.h1 className="p-base w-fit font-semibold text-primary z-10 flex-shrink-0">
        [CONTACT US ]
      </motion.h1> */}
      <div className="absolute inset-0 " />
      <form
        ref={formRef}
        onSubmit={handleSubmit}
        className="relative max-w-screen-3xl p-base mx-auto px-4 sm:px-6 md:px-8 py-8 md:py-16 text-white z-10 font-light /60"
        encType="multipart/form-data"
      >
        <p
          className={`text-xl xs:text-3xl xsm:text-4xl md:text-7xl  3xl:text-[4em] font-extrabold leading-tight `}
        >
          work with
        </p>
        <p
          className={`text-4xl  xs:text-6xl xsm:text-7xl  md:text-9xl   3xl:text-[8.7rem] font-extrabold leading-tight text-primary mb-10 md:mb-20 `}
        >
          griffty!
        </p>

        {/* ...inputs as before... */}
        <label htmlFor="fullName" className=" mt-4 block">
          I'M
        </label>
        <input
          type="text"
          id="fullName"
          name="fullName"
          required
          className="mt-1 mb-4 p-2 border-b border-white w-full bg-transparent text-white"
          placeholder="JOHN DOE"
        />
        <div className="flex flex-col md:flex-row md:gap-16">
          <div className="flex-1">
            <label htmlFor="email" className=" block">
              HERE IS MY EMAIL
            </label>
            <input
              type="email"
              id="email"
              name="email"
              required
              className="mt-1 mb-4 p-2 border-b border-white w-full bg-transparent text-white"
              placeholder="JOHN@EMAIL.COM"
            />
          </div>
          <div className="flex-1">
            <label htmlFor="contact" className=" block">
              HERE IS MY PHONE NUMBER
            </label>
            <input
              type="tel"
              id="contact"
              name="contact"
              required
              className="mt-1 mb-4 p-2 border-b border-white w-full bg-transparent text-white"
              placeholder="+977 (980) 123 4567"
            />
          </div>
        </div>
        <label htmlFor="coverLetter" className=" block">
          MY COVER LETTER
        </label>
        <textarea
          id="coverLetter"
          name="coverLetter"
          rows={2}
          required
          className="mt-1 mb-4 p-2 border-b border-white w-full bg-transparent text-white resize-none"
          placeholder="MY COVER LETTER GOES LIKE..."
        />

        <select
          id="position"
          name="position"
          required
          defaultValue={"Select a position"}
          className="mt-1 mb-4 p-2 border-b border-white w-1/2 md:w-2/5 xl:w-1/5 bg-transparent text-white placeholder-gray-400 focus:outline-none focus:border-amber-400 appearance-none cursor-pointer bg-[url('data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 20 20%22 fill=%22white%22%3E%3Cpath fillRule=%22evenodd%22 d=%22M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z%22 clipRule=%22evenodd%22/%3E%3C/svg%3E')] bg-no-repeat bg-[right_0.5rem_center] [background-size:1.5em_1.5em]"
        >
          <option
            value={""}
            defaultValue={"Select a position"}
            className="bg-gray-800 text-gray-400"
          >
            Select a position
          </option>
          {jobs.map((job) => (
            <option
              key={job.id}
              value={job.title}
              className="bg-gray-800 text-white"
            >
              {job.title}
            </option>
          ))}
        </select>

        <div className="flex flex-col">
          <label htmlFor="attachment" className=" my-2 lg:text-2xl text-xl">
            HERE'S MY CV
          </label>
          <input
            type="file"
            id="attachment"
            name="attachment"
            required
            accept=".pdf,.doc,.docx"
            className="
    text-white 
    file:bg-white 
    file:text-black 
    file:font-normal 
    font-extralight 
    file:rounded-full 
    mt-4 
    file:px-1 file:py-0.5
    sm:file:px-4 sm:file:py-2
    text-[0.75rem] sm:text-[1rem] 
    file:border-0
  "
          />

          <p className=" text-[1rem] font-light text-white mt-4">
            Accepted Formats:{" "}
            <span className="text-primary">.pdf, .doc, .docx. </span> Send mail
            at hr@griffitystudios.com for any inquiries.
          </p>
        </div>
   {/* ✅ reCAPTCHA */}
        {recaptchaSiteKey ? (
          <ReCAPTCHA
            sitekey={recaptchaSiteKey}
            onChange={(t) => setToken(t)}
            className="my-5"
          />
        ) : (
          <p className="text-red-500 my-5">
            reCAPTCHA is not configured. Please add NEXT_PUBLIC_RECAPTCHA_SITE_KEY.
          </p>
        )}

        <button
          type="submit"
          disabled={status === "sending" || status === "sent"}
          className="mt-5 px-6 py-3 bg-primary text-body font-normal rounded-full disabled:opacity-60 disabled:cursor-not-allowed"
        >
          {status === "sending" ? "Sending..." : status === "sent" ? "Sent!" : "Submit"}
        </button>

        {status === "error" && <p className="text-red-500 mt-2">{errorMessage}</p>}
        {status === "sent" && <p className="text-green-500 mt-2">Application submitted successfully!</p>}
      </form>
    </section>
  );
};

export default JobForm;
