export interface PostSummary {
  id: string;
  slug: string;
  title: string;
  excerpt: string | null;
  category: string;
  iconName: string;
  coverImage: string | null;
  readTimeMinutes: number;
  publishedAt: string | null;
}

export interface TrainingSessionItem {
  id: string;
  dateLabel: string;
  city: string;
  status: "AVAILABLE" | "LIMITED" | "SOLD_OUT" | "CANCELLED";
  statusLabel: string | null;
  course: {
    id: string;
    slug: string;
    title: string;
  };
}

export interface TrainingsResponse {
  courses: Array<{
    id: string;
    slug: string;
    badge: string;
    title: string;
    description: string;
    priceEur: number;
    featured: boolean;
    iconName: string;
    highlights: string[];
  }>;
  sessions: TrainingSessionItem[];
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

export const api = {
  getPosts: async (limit = 3): Promise<PostSummary[]> => {
    const res = await request<{ data: PostSummary[] }>(`/api/posts?limit=${limit}`);
    return res.data;
  },
  getTrainings: async (): Promise<TrainingsResponse> => {
    const res = await request<{ data: TrainingsResponse }>("/api/trainings");
    return res.data;
  },
  createConsultation: async (payload: { email: string; source?: string }) => {
    const res = await request<{ data: { id: string; email: string } }>("/api/consultations", {
      method: "POST",
      body: JSON.stringify(payload),
    });
    return res.data;
  },
};
