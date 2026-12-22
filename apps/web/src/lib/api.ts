export type TrainingFormatType = "VIDEO" | "PDF" | "MIXED";

export interface TrainingCategorySummary {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  publishedCount: number;
}

export interface OnlineTrainingSummary {
  id: string;
  slug: string;
  title: string;
  shortDescription: string | null;
  description: string | null;
  coverImage: string | null;
  pricePln: number;
  format: TrainingFormatType;
  category: {
    id: string;
    slug: string;
    name: string;
  };
  episodeCount: number;
  materialCount: number;
  totalDurationSeconds: number;
  hasFreePreview: boolean;
}

export interface OnlineTrainingEpisodePublic {
  id: string;
  title: string;
  description: string | null;
  durationSeconds: number;
  sortOrder: number;
  isFreePreview: boolean;
  previewSourceType: "EMBED" | "UPLOAD" | null;
  previewVideoUrl: string | null;
}

export interface OnlineTrainingMaterialPublic {
  id: string;
  title: string;
  description: string | null;
  fileName: string | null;
  fileSizeBytes: number | null;
  sortOrder: number;
}

export interface OnlineTrainingDetail extends OnlineTrainingSummary {
  episodes: OnlineTrainingEpisodePublic[];
  materials: OnlineTrainingMaterialPublic[];
}

export interface TrainingCatalogResponse {
  categories: TrainingCategorySummary[];
  trainings: OnlineTrainingSummary[];
}

const API_BASE = import.meta.env.VITE_API_URL ?? "";

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: {
      "Content-Type": "application/json",
      ...init?.headers,
    },
    ...init,
  });

  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(body.error || `Request failed (${response.status})`);
  }

  return response.json() as Promise<T>;
}

export function formatDuration(seconds: number): string {
  if (!seconds || seconds <= 0) return "";
  const mins = Math.round(seconds / 60);
  if (mins < 60) return `${mins} min`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m > 0 ? `${h} h ${m} min` : `${h} h`;
}

export function formatPricePln(pricePln: number): string {
  if (!pricePln || pricePln <= 0) return "Free";
  return `${pricePln.toLocaleString("pl-PL")} PLN`;
}

export const api = {
  getTrainingCatalog: async (params?: {
    category?: string;
    format?: TrainingFormatType;
  }): Promise<TrainingCatalogResponse> => {
    const search = new URLSearchParams();
    if (params?.category) search.set("category", params.category);
    if (params?.format) search.set("format", params.format);
    const qs = search.toString();
    const res = await request<{ data: TrainingCatalogResponse }>(
      `/api/trainings/catalog${qs ? `?${qs}` : ""}`
    );
    return res.data;
  },
  getTrainingBySlug: async (slug: string): Promise<OnlineTrainingDetail> => {
    const res = await request<{ data: OnlineTrainingDetail }>(
      `/api/trainings/catalog/${encodeURIComponent(slug)}`
    );
    return res.data;
  },
  createConsultation: async (payload: {
    email: string;
    name?: string;
    phone?: string;
    message?: string;
    source?: string;
  }) => {
    const res = await request<{ data: { id: string; email: string } }>(
      "/api/consultations",
      {
        method: "POST",
        body: JSON.stringify(payload),
      }
    );
    return res.data;
  },
  getContactChallenge: async (): Promise<{
    question: string;
    token: string;
    expiresInSeconds: number;
  }> => {
    const res = await request<{
      data: { question: string; token: string; expiresInSeconds: number };
    }>("/api/contact/challenge", { cache: "no-store" });
    return res.data;
  },
  sendContactMessage: async (payload: {
    name: string;
    email: string;
    message: string;
    website: string;
    challengeToken: string;
    challengeAnswer: number;
    consent: true;
  }): Promise<{
    id?: string | null;
    to: string;
    delivered?: boolean;
  }> => {
    const res = await request<{
      data: { id?: string | null; to: string; delivered?: boolean };
    }>("/api/contact", {
      method: "POST",
      body: JSON.stringify(payload),
    });
    return res.data;
  },
};
