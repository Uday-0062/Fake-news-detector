export type VerdictType = 'LIKELY_REAL' | 'LIKELY_FAKE' | 'UNVERIFIED';

export type ClaimStatus = 'SUPPORTED' | 'CONTRADICTED' | 'UNVERIFIED';

export type PhraseSeverity = 'HIGH' | 'MEDIUM';

export interface ExtractedClaim {
  statement: string;
  status: ClaimStatus;
  rationale: string;
}

export interface SuspiciousPhrase {
  phrase: string;
  reason: string;
  severity: PhraseSeverity;
}

export interface GroundingSource {
  title: string;
  url: string;
  domain: string;
}

export interface AnalysisResult {
  id: string;
  analyzedAt: string;
  inputText: string;
  verdict: VerdictType;
  confidenceScore: number;
  summary: string;
  detailedExplanation: string;
  factVsPredictionNote: string;
  claims: ExtractedClaim[];
  suspiciousPhrases: SuspiciousPhrase[];
  sources: GroundingSource[];
  recommendation: string;
  isDemoSample?: boolean;
}

export interface SampleNewsItem {
  id: string;
  label: string;
  category: string;
  headline: string;
  text: string;
  demoReport: Omit<AnalysisResult, 'id' | 'analyzedAt' | 'inputText'>;
}
