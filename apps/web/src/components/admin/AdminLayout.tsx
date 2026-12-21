import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  FolderKanban,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Menu,
  Users,
  X,
} from "lucide-react";
import { useState } from "react";
import { Link, NavLink, Navigate, Outlet, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { adminApi, type AuthUser } from "@/lib/adminApi";

export const AdminLayout = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [mobileOpen, setMobileOpen] = useState(false);

  const { data: user, isLoading, isError } = useQuery<AuthUser>({
    queryKey: ["auth", "me"],
    queryFn: adminApi.me,
    retry: false,
  });

  const logoutMutation = useMutation({
    mutationFn: adminApi.logout,
    onSuccess: () => {
      queryClient.clear();
      toast.success("Wylogowano z panelu administracyjnego.");
      navigate("/admin/login", { replace: true });
    },
  });

  if (isLoading) {
    return (
      <div className="min-h-screen bg-washi flex items-center justify-center">
        <div className="text-center">
          <div className="w-10 h-10 border-2 border-sand border-t-walnut rounded-full animate-spin mx-auto mb-4" />
          <p className="text-xs uppercase tracking-[0.25em] text-walnut/60">Ładowanie panelu...</p>
        </div>
      </div>
    );
  }

  if (isError || !user || (user.role !== "ADMIN" && user.role !== "EDITOR")) {
    return <Navigate to="/admin/login" replace />;
  }

  const navItems = [
    { to: "/admin", label: "Pulpit", icon: LayoutDashboard, end: true },
    { to: "/admin/categories", label: "Kategorie szkoleń", icon: FolderKanban, end: false },
    { to: "/admin/trainings", label: "Szkolenia online", icon: GraduationCap, end: false },
    ...(user.role === "ADMIN"
      ? [{ to: "/admin/users", label: "Użytkownicy", icon: Users, end: false }]
      : []),
  ];

  const renderNav = (onSelect?: () => void) => (
    <div className="flex flex-col h-full">
      <div className="px-6 py-7 border-b border-washi/10">
        <Link to="/admin" className="flex items-center gap-3" onClick={onSelect}>
          <span className="w-10 h-10 bg-hanko text-washi font-serif text-lg flex items-center justify-center rounded-[3px] shrink-0">
            師
          </span>
          <div>
            <p className="font-serif text-lg tracking-wide text-washi leading-none">Kami Sensei</p>
            <p className="text-[10px] uppercase tracking-[0.25em] text-sand/70 mt-1.5">Panel Akademii</p>
          </div>
        </Link>
      </div>

      <nav className="flex-1 px-4 py-6 space-y-1.5">
        {navItems.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            onClick={onSelect}
            className={({ isActive }) =>
              `flex items-center gap-3.5 px-4 py-3 text-sm rounded-sm transition-colors ${
                isActive
                  ? "bg-washi/12 text-washi font-medium border-l-2 border-hanko"
                  : "text-sand/80 hover:bg-washi/5 hover:text-washi"
              }`
            }
          >
            <Icon className="w-4 h-4 shrink-0" />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="p-4 border-t border-washi/10 space-y-2">
        <div className="px-3 py-2 rounded-sm bg-washi/5">
          <p className="text-xs font-medium text-washi truncate">{user.name}</p>
          <p className="text-[11px] text-sand/65 truncate">{user.email}</p>
          <span className="inline-block mt-1.5 text-[10px] uppercase tracking-widest px-2 py-0.5 bg-hanko/80 text-washi rounded-sm">
            {user.role === "ADMIN" ? "Administrator" : "Redaktor"}
          </span>
        </div>
        <Link
          to="/"
          className="flex items-center gap-3 px-3 py-2 text-xs uppercase tracking-widest text-sand/75 hover:text-washi transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Strona główna
        </Link>
        <button
          type="button"
          onClick={() => logoutMutation.mutate()}
          disabled={logoutMutation.isPending}
          className="w-full flex items-center gap-3 px-3 py-2 text-xs uppercase tracking-widest text-sand/75 hover:text-washi transition-colors text-left"
        >
          <LogOut className="w-3.5 h-3.5" />
          Wyloguj się
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-washi text-walnut flex">
      {/* Desktop sidebar */}
      <aside className="hidden lg:block w-64 bg-forest text-washi shrink-0 sticky top-0 h-screen">
        {renderNav()}
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-walnut/50 backdrop-blur-xs" onClick={() => setMobileOpen(false)} />
          <aside className="relative z-10 w-64 bg-forest text-washi h-full">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="absolute top-5 right-4 text-sand hover:text-washi"
              aria-label="Zamknij menu"
            >
              <X className="w-5 h-5" />
            </button>
            {renderNav(() => setMobileOpen(false))}
          </aside>
        </div>
      )}

      {/* Main area */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="lg:hidden sticky top-0 z-30 bg-forest text-washi px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="w-8 h-8 bg-hanko text-washi font-serif text-base flex items-center justify-center rounded-[3px]">
              師
            </span>
            <span className="font-serif tracking-wide">Kami Sensei · Admin</span>
          </div>
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="p-2 text-sand hover:text-washi"
            aria-label="Otwórz menu"
          >
            <Menu className="w-5 h-5" />
          </button>
        </header>

        <main className="flex-1 p-6 lg:p-10 max-w-7xl w-full mx-auto">
          <Outlet context={{ user }} />
        </main>
      </div>
    </div>
  );
};
