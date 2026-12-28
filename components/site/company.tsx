"use client";

import { createContext, useContext } from "react";
import type { Company } from "@/lib/content";

const CompanyContext = createContext<Company | null>(null);

/** Gives the header, menu and forms the contact details that are set in the admin panel. */
export const CompanyProvider = ({ company, children }: { company: Company; children: React.ReactNode }) => <CompanyContext.Provider value={company}>{children}</CompanyContext.Provider>;
export const useCompany = () => useContext(CompanyContext)!;
