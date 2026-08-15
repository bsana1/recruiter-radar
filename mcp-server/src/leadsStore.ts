import { existsSync, readFileSync, writeFileSync } from "node:fs";

/**
 * One researched recruiter, and the final deliverable this whole project is
 * building toward: who to contact, where they worked when they reached out,
 * and where they work now.
 */
export interface LeadRecord {
  conversationId: string;
  messageDate: string;
  recruiterName: string;
  recruiterProfileUrl: string | null;
  companyAtOutreach: string;
  currentCompany: string | null;
  currentRole: string | null;
  worthContacting: boolean;
  reason: string;
  confidence: number;
  researchedAt: string;
  /** Set by recomputeVerdicts.ts once company research is available; absent on records not yet re-evaluated. */
  companyGrowthStage?: string | null;
}

export function loadLeads(path: string): LeadRecord[] {
  if (!existsSync(path)) {
    return [];
  }
  return JSON.parse(readFileSync(path, "utf-8"));
}

export function saveLeads(path: string, leads: LeadRecord[]): void {
  writeFileSync(path, JSON.stringify(leads, null, 2));
}

/** Replaces an existing record for the same conversation, or appends a new one. */
export function upsertLead(leads: LeadRecord[], lead: LeadRecord): LeadRecord[] {
  const withoutExisting = leads.filter((l) => l.conversationId !== lead.conversationId);
  return [...withoutExisting, lead];
}

/**
 * Finds prior research for the same person by profile URL, so someone who
 * messaged from multiple conversations only gets researched once. Falls
 * back to null (no reuse) when the profile URL is unknown - name-only
 * matching is too unreliable to dedup on.
 */
export function findExistingResearch(leads: LeadRecord[], recruiterProfileUrl: string | null): LeadRecord | null {
  if (!recruiterProfileUrl) {
    return null;
  }
  return leads.find((l) => l.recruiterProfileUrl === recruiterProfileUrl) ?? null;
}
