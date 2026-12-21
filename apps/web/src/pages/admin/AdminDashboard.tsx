import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  FileText,
  Film,
  FolderKanban,
  GraduationCap,
  KeyRound,
  Plus,
  Users,
} from "lucide-react";
import { Link } from "react-router-dom";
import { adminApi, type TrainingFormat, type TrainingStatus } from "@/lib/adminApi";

const statusLabel: Record<TrainingStatus, { label: string; cls: string }> = {
  PUBLISHED: { label: "Opublikowane", cls: "bg-moss/15 text-forest" },
  DRAFT: { label: "Szkic", cls: "bg-oat text-walnut/80" },
  ARCHIVED: { label: "Archiwum", cls: "bg-sand/50 text-walnut/60" },
};

const formatLabel: Record<TrainingFormat, string> = {
  VIDEO: "Wideo (odcinki)",
  PDF: "Materiały PDF",
  MIXED: "Wideo + PDF",
};

export const AdminDashboard = () => {
  const { data, isLoading } = useQuery({
    queryKey: ["admin", "stats"],
    queryFn: adminApi.getStats,
  });

  const counts = data?.counts;

  const cards = [
    { label: "Kategorie szkoleń", value: counts?.categories ?? 0, icon: FolderKanban, to: "/admin/categories" },
    {
      label: "Szkolenia online",
      value: counts?.trainings ?? 0,
      sub: counts ? `${counts.publishedTrainings} opublikowanych` : undefined,
      icon: GraduationCap,
      to: "/admin/trainings",
    },
    { label: "Odcinki wideo", value: counts?.episodes ?? 0, icon: Film, to: "/admin/trainings" },
    { label: "Materiały PDF", value: counts?.materials ?? 0, icon: FileText, to: "/admin/trainings" },
    { label: "Użytkownicy", value: counts?.users ?? 0, icon: Users, to: "/admin/users" },
    { label: "Nadane dostępy", value: counts?.enrollments ?? 0, icon: KeyRound, to: "/admin/users" },
  ];

  return (
    <div className="space-y-10">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.3em] text-moss mb-2">Kami Sensei · E-learning</p>
          <h1 className="font-serif text-3xl lg:text-4xl text-walnut">Pulpit administracyjny</h1>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link
            to="/admin/categories"
            className="border border-walnut text-walnut px-4 py-2.5 text-xs uppercase tracking-widest hover:bg-oat transition-colors inline-flex items-center gap-2"
          >
            <FolderKanban className="w-3.5 h-3.5" />
            Kategorie
          </Link>
          <Link
            to="/admin/trainings"
            className="bg-forest text-washi px-5 py-2.5 text-xs uppercase tracking-widest hover:bg-walnut transition-colors inline-flex items-center gap-2"
          >
            <Plus className="w-3.5 h-3.5" />
            Nowe szkolenie
          </Link>
        </div>
      </div>

      {/* KPI cards */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 lg:gap-6">
        {cards.map(({ label, value, sub, icon: Icon, to }) => (
          <Link
            key={label}
            to={to}
            className="bg-white border border-sand p-6 hover:border-wood transition-colors group"
          >
            <div className="flex items-start justify-between">
              <p className="text-xs uppercase tracking-widest text-walnut/65">{label}</p>
              <Icon className="w-4 h-4 text-wood group-hover:text-hanko transition-colors" />
            </div>
            <p className="font-serif text-4xl text-walnut mt-4">
              {isLoading ? "—" : value}
            </p>
            {sub && <p className="text-xs text-walnut/60 mt-1">{sub}</p>}
          </Link>
        ))}
      </div>

      {/* Recent trainings */}
      <div className="bg-white border border-sand">
        <div className="px-6 py-5 border-b border-sand flex items-center justify-between">
          <div>
            <h2 className="font-serif text-xl text-walnut">Ostatnio edytowane szkolenia</h2>
            <p className="text-xs text-walnut/60 mt-1">Kliknij szkolenie, aby zarządzać odcinkami wideo i plikami PDF.</p>
          </div>
          <Link
            to="/admin/trainings"
            className="text-xs uppercase tracking-widest text-wood hover:text-walnut inline-flex items-center gap-1.5"
          >
            Wszystkie <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {isLoading ? (
          <div className="p-8 text-sm text-walnut/60">Ładowanie szkoleń...</div>
        ) : !data?.recentTrainings.length ? (
          <div className="p-10 text-center">
            <p className="text-sm text-walnut/70 mb-4">Nie utworzono jeszcze żadnych szkoleń elektronicznych.</p>
            <Link
              to="/admin/trainings"
              className="bg-forest text-washi px-5 py-2.5 text-xs uppercase tracking-widest inline-flex items-center gap-2"
            >
              <Plus className="w-3.5 h-3.5" /> Dodaj pierwsze szkolenie
            </Link>
          </div>
        ) : (
          <div className="divide-y divide-sand/70">
            {data.recentTrainings.map((t) => {
              const st = statusLabel[t.status];
              return (
                <Link
                  key={t.id}
                  to={`/admin/trainings/${t.id}`}
                  className="px-6 py-4 flex flex-wrap items-center justify-between gap-4 hover:bg-washi/60 transition-colors"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <span className="text-[11px] uppercase tracking-widest text-hanko">
                        {t.category.name}
                      </span>
                      <span className="text-sand">·</span>
                      <span className="text-xs text-walnut/60">{formatLabel[t.format]}</span>
                    </div>
                    <p className="font-serif text-lg text-walnut mt-1">{t.title}</p>
                  </div>

                  <div className="flex items-center gap-4 text-xs text-walnut/70">
                    <span>{t._count.episodes} odc. wideo</span>
                    <span>{t._count.materials} PDF</span>
                    <span className="font-medium text-walnut">{t.pricePln} zł</span>
                    <span className={`px-2.5 py-1 text-[11px] uppercase tracking-wider rounded-sm ${st.cls}`}>
                      {st.label}
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
