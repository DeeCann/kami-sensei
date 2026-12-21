export type UserRole = "ADMIN" | "EDITOR" | "STUDENT";
export type TrainingFormat = "VIDEO" | "PDF" | "MIXED";
export type TrainingStatus = "DRAFT" | "PUBLISHED" | "ARCHIVED";
export type VideoSourceType = "EMBED" | "UPLOAD";

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  active: boolean;
}

export interface TrainingCategory {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  sortOrder: number;
  active: boolean;
  createdAt: string;
  updatedAt: string;
  _count: {
    trainings: number;
  };
}

export interface TrainingEpisode {
  id: string;
  trainingId: string;
  title: string;
  description: string | null;
  durationSeconds: number;
  sourceType: VideoSourceType;
  videoUrl: string;
  sortOrder: number;
  isFreePreview: boolean;
  published: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface TrainingMaterial {
  id: string;
  trainingId: string;
  title: string;
  description: string | null;
  fileUrl: string;
  fileName: string | null;
  fileSizeBytes: number | null;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface OnlineTrainingListItem {
  id: string;
  categoryId: string;
  category: { id: string; name: string; slug: string };
  slug: string;
  title: string;
  shortDescription: string | null;
  description: string | null;
  coverImage: string | null;
  pricePln: number;
  format: TrainingFormat;
  status: TrainingStatus;
  sortOrder: number;
  totalDurationSeconds: number;
  createdAt: string;
  updatedAt: string;
  _count: {
    episodes: number;
    materials: number;
    enrollments: number;
  };
}

export interface OnlineTrainingDetail {
  id: string;
  categoryId: string;
  category: { id: string; name: string; slug: string };
  slug: string;
  title: string;
  shortDescription: string | null;
  description: string | null;
  coverImage: string | null;
  pricePln: number;
  format: TrainingFormat;
  status: TrainingStatus;
  sortOrder: number;
  episodes: TrainingEpisode[];
  materials: TrainingMaterial[];
  _count: {
    enrollments: number;
  };
  createdAt: string;
  updatedAt: string;
}

export interface AdminUser {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  active: boolean;
  lastLoginAt: string | null;
  createdAt: string;
  enrollments: Array<{
    id: string;
    trainingId: string;
    grantedBy: string | null;
    createdAt: string;
    training: {
      id: string;
      title: string;
      category: { name: string };
    };
  }>;
}

export interface AdminStats {
  counts: {
    categories: number;
    trainings: number;
    publishedTrainings: number;
    episodes: number;
    materials: number;
    users: number;
    enrollments: number;
  };
  recentTrainings: Array<{
    id: string;
    title: string;
    format: TrainingFormat;
    status: TrainingStatus;
    pricePln: number;
    updatedAt: string;
    category: { id: string; name: string };
    _count: { episodes: number; materials: number; enrollments: number };
  }>;
}

export interface UploadResult {
  url: string;
  fileName: string;
  storedName: string;
  mimeType: string;
  sizeBytes: number;
}

const API_BASE = import.meta.env.VITE_API_URL ?? "";

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const isFormData = init?.body instanceof FormData;
  const response = await fetch(`${API_BASE}${path}`, {
    credentials: "include",
    headers: {
      ...(isFormData ? {} : { "Content-Type": "application/json" }),
      ...init?.headers,
    },
    ...init,
  });

  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(body.error || `Błąd zapytania (${response.status})`);
  }

  return response.json() as Promise<T>;
}

export const adminApi = {
  // Auth
  login: async (email: string, password: string): Promise<AuthUser> => {
    const res = await request<{ data: AuthUser }>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
    return res.data;
  },
  logout: async () => {
    await request("/api/auth/logout", { method: "POST" });
  },
  me: async (): Promise<AuthUser> => {
    const res = await request<{ data: AuthUser }>("/api/auth/me");
    return res.data;
  },

  // Stats
  getStats: async (): Promise<AdminStats> => {
    const res = await request<{ data: AdminStats }>("/api/admin/stats");
    return res.data;
  },

  // Uploads (PDF, cover image, video file)
  uploadFile: async (file: File): Promise<UploadResult> => {
    const formData = new FormData();
    formData.append("file", file);
    const res = await request<{ data: UploadResult }>("/api/admin/uploads", {
      method: "POST",
      body: formData,
    });
    return res.data;
  },

  // Categories
  getCategories: async (): Promise<TrainingCategory[]> => {
    const res = await request<{ data: TrainingCategory[] }>("/api/admin/categories");
    return res.data;
  },
  createCategory: async (payload: {
    name: string;
    slug?: string;
    description?: string;
    sortOrder?: number;
    active?: boolean;
  }): Promise<TrainingCategory> => {
    const res = await request<{ data: TrainingCategory }>("/api/admin/categories", {
      method: "POST",
      body: JSON.stringify(payload),
    });
    return res.data;
  },
  updateCategory: async (
    id: string,
    payload: Partial<{
      name: string;
      slug: string;
      description: string | null;
      sortOrder: number;
      active: boolean;
    }>,
  ): Promise<TrainingCategory> => {
    const res = await request<{ data: TrainingCategory }>(`/api/admin/categories/${id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
    return res.data;
  },
  deleteCategory: async (id: string) => {
    await request(`/api/admin/categories/${id}`, { method: "DELETE" });
  },

  // Online Trainings
  getTrainings: async (filters?: {
    categoryId?: string;
    status?: string;
    search?: string;
  }): Promise<OnlineTrainingListItem[]> => {
    const params = new URLSearchParams();
    if (filters?.categoryId) params.set("categoryId", filters.categoryId);
    if (filters?.status) params.set("status", filters.status);
    if (filters?.search) params.set("search", filters.search);
    const qs = params.toString() ? `?${params.toString()}` : "";
    const res = await request<{ data: OnlineTrainingListItem[] }>(`/api/admin/trainings${qs}`);
    return res.data;
  },
  getTraining: async (id: string): Promise<OnlineTrainingDetail> => {
    const res = await request<{ data: OnlineTrainingDetail }>(`/api/admin/trainings/${id}`);
    return res.data;
  },
  createTraining: async (payload: {
    categoryId: string;
    title: string;
    shortDescription?: string;
    description?: string;
    coverImage?: string;
    pricePln: number;
    format: TrainingFormat;
    status: TrainingStatus;
  }): Promise<OnlineTrainingListItem> => {
    const res = await request<{ data: OnlineTrainingListItem }>("/api/admin/trainings", {
      method: "POST",
      body: JSON.stringify(payload),
    });
    return res.data;
  },
  updateTraining: async (
    id: string,
    payload: Partial<{
      categoryId: string;
      title: string;
      slug: string;
      shortDescription: string | null;
      description: string | null;
      coverImage: string | null;
      pricePln: number;
      format: TrainingFormat;
      status: TrainingStatus;
      sortOrder: number;
    }>,
  ): Promise<OnlineTrainingDetail> => {
    const res = await request<{ data: OnlineTrainingDetail }>(`/api/admin/trainings/${id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
    return res.data;
  },
  deleteTraining: async (id: string) => {
    await request(`/api/admin/trainings/${id}`, { method: "DELETE" });
  },

  // Episodes
  createEpisode: async (
    trainingId: string,
    payload: {
      title: string;
      description?: string;
      durationSeconds: number;
      sourceType: VideoSourceType;
      videoUrl: string;
      isFreePreview?: boolean;
      published?: boolean;
    },
  ): Promise<TrainingEpisode> => {
    const res = await request<{ data: TrainingEpisode }>(
      `/api/admin/trainings/${trainingId}/episodes`,
      {
        method: "POST",
        body: JSON.stringify(payload),
      },
    );
    return res.data;
  },
  updateEpisode: async (
    episodeId: string,
    payload: Partial<{
      title: string;
      description: string | null;
      durationSeconds: number;
      sourceType: VideoSourceType;
      videoUrl: string;
      isFreePreview: boolean;
      published: boolean;
    }>,
  ): Promise<TrainingEpisode> => {
    const res = await request<{ data: TrainingEpisode }>(
      `/api/admin/trainings/episodes/${episodeId}`,
      {
        method: "PATCH",
        body: JSON.stringify(payload),
      },
    );
    return res.data;
  },
  reorderEpisodes: async (trainingId: string, ids: string[]): Promise<TrainingEpisode[]> => {
    const res = await request<{ data: TrainingEpisode[] }>(
      `/api/admin/trainings/${trainingId}/episodes/reorder`,
      {
        method: "POST",
        body: JSON.stringify({ ids }),
      },
    );
    return res.data;
  },
  deleteEpisode: async (episodeId: string) => {
    await request(`/api/admin/trainings/episodes/${episodeId}`, { method: "DELETE" });
  },

  // PDF Materials
  createMaterial: async (
    trainingId: string,
    payload: {
      title: string;
      description?: string;
      fileUrl: string;
      fileName?: string | null;
      fileSizeBytes?: number | null;
    },
  ): Promise<TrainingMaterial> => {
    const res = await request<{ data: TrainingMaterial }>(
      `/api/admin/trainings/${trainingId}/materials`,
      {
        method: "POST",
        body: JSON.stringify(payload),
      },
    );
    return res.data;
  },
  updateMaterial: async (
    materialId: string,
    payload: Partial<{
      title: string;
      description: string | null;
      fileUrl: string;
      fileName: string | null;
      fileSizeBytes: number | null;
    }>,
  ): Promise<TrainingMaterial> => {
    const res = await request<{ data: TrainingMaterial }>(
      `/api/admin/trainings/materials/${materialId}`,
      {
        method: "PATCH",
        body: JSON.stringify(payload),
      },
    );
    return res.data;
  },
  reorderMaterials: async (trainingId: string, ids: string[]): Promise<TrainingMaterial[]> => {
    const res = await request<{ data: TrainingMaterial[] }>(
      `/api/admin/trainings/${trainingId}/materials/reorder`,
      {
        method: "POST",
        body: JSON.stringify({ ids }),
      },
    );
    return res.data;
  },
  deleteMaterial: async (materialId: string) => {
    await request(`/api/admin/trainings/materials/${materialId}`, { method: "DELETE" });
  },

  // Users
  getUsers: async (filters?: { search?: string; role?: string }): Promise<AdminUser[]> => {
    const params = new URLSearchParams();
    if (filters?.search) params.set("search", filters.search);
    if (filters?.role) params.set("role", filters.role);
    const qs = params.toString() ? `?${params.toString()}` : "";
    const res = await request<{ data: AdminUser[] }>(`/api/admin/users${qs}`);
    return res.data;
  },
  createUser: async (payload: {
    email: string;
    name: string;
    password: string;
    role: UserRole;
    active: boolean;
  }): Promise<AdminUser> => {
    const res = await request<{ data: AdminUser }>("/api/admin/users", {
      method: "POST",
      body: JSON.stringify(payload),
    });
    return res.data;
  },
  updateUser: async (
    id: string,
    payload: Partial<{
      email: string;
      name: string;
      password: string;
      role: UserRole;
      active: boolean;
    }>,
  ): Promise<AdminUser> => {
    const res = await request<{ data: AdminUser }>(`/api/admin/users/${id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
    return res.data;
  },
  deleteUser: async (id: string) => {
    await request(`/api/admin/users/${id}`, { method: "DELETE" });
  },
  syncUserEnrollments: async (userId: string, trainingIds: string[]): Promise<AdminUser> => {
    const res = await request<{ data: AdminUser }>(`/api/admin/users/${userId}/enrollments`, {
      method: "PUT",
      body: JSON.stringify({ trainingIds }),
    });
    return res.data;
  },
};

export function formatDuration(totalSeconds: number): string {
  if (!totalSeconds || totalSeconds <= 0) return "0:00";
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  if (hours > 0) {
    return `${hours} godz. ${minutes} min`;
  }
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

export function formatDurationInput(totalSeconds: number): string {
  if (!totalSeconds || totalSeconds <= 0) return "0:00";
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

export function parseDurationToSeconds(input: string): number {
  const trimmed = input.trim();
  if (!trimmed) return 0;
  if (/^\d+$/.test(trimmed)) {
    return parseInt(trimmed, 10) * 60;
  }
  const parts = trimmed.split(":").map((part) => parseInt(part, 10));
  if (parts.some((n) => Number.isNaN(n) || n < 0)) return 0;
  if (parts.length === 2) {
    return parts[0] * 60 + parts[1];
  }
  if (parts.length === 3) {
    return parts[0] * 3600 + parts[1] * 60 + parts[2];
  }
  return 0;
}

export function formatBytes(bytes: number | null | undefined): string {
  if (!bytes || bytes <= 0) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function normalizeEmbedUrl(rawUrl: string): string {
  const url = rawUrl.trim();
  const ytMatch = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([A-Za-z0-9_-]{11})/);
  if (ytMatch) {
    return `https://www.youtube-nocookie.com/embed/${ytMatch[1]}?rel=0&modestbranding=1`;
  }
  const vimeoMatch = url.match(/^https?:\/\/(?:www\.)?vimeo\.com\/(\d+)/);
  if (vimeoMatch) {
    return `https://player.vimeo.com/video/${vimeoMatch[1]}?dnt=1`;
  }
  return url;
}
