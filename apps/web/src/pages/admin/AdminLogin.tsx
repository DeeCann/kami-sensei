import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Lock } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { adminApi } from "@/lib/adminApi";

export const AdminLogin = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const { data: existingUser } = useQuery({
    queryKey: ["auth", "me"],
    queryFn: adminApi.me,
    retry: false,
  });

  const loginMutation = useMutation({
    mutationFn: () => adminApi.login(email, password),
    onSuccess: (user) => {
      if (user.role !== "ADMIN" && user.role !== "EDITOR") {
        toast.error("To konto nie ma uprawnień do panelu administracyjnego.");
        return;
      }
      queryClient.setQueryData(["auth", "me"], user);
      toast.success(`Witaj, ${user.name}`);
      navigate("/admin", { replace: true });
    },
    onError: (error: Error) => {
      toast.error(error.message || "Nie udało się zalogować.");
    },
  });

  if (existingUser && (existingUser.role === "ADMIN" || existingUser.role === "EDITOR")) {
    return <Navigate to="/admin" replace />;
  }

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    loginMutation.mutate();
  };

  return (
    <div className="min-h-screen bg-washi flex items-center justify-center px-6 py-12">
      <div className="w-full max-w-md bg-white border border-sand p-8 sm:p-10 shadow-sm">
        <div className="flex items-center gap-4 mb-8">
          <span className="w-12 h-12 bg-hanko text-washi font-serif text-2xl flex items-center justify-center rounded-[3px]">
            師
          </span>
          <div>
            <p className="text-[11px] uppercase tracking-[0.3em] text-moss">Kami Sensei</p>
            <h1 className="font-serif text-2xl text-walnut mt-0.5">Panel administracyjny</h1>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label htmlFor="admin-email" className="block text-xs uppercase tracking-widest text-walnut/70 mb-2">
              Adres e-mail
            </label>
            <input
              id="admin-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@kamisensei.com"
              className="w-full bg-washi border border-sand px-4 py-3 text-sm focus:outline-none focus:border-wood"
            />
          </div>

          <div>
            <label htmlFor="admin-password" className="block text-xs uppercase tracking-widest text-walnut/70 mb-2">
              Hasło
            </label>
            <input
              id="admin-password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••••••"
              className="w-full bg-washi border border-sand px-4 py-3 text-sm focus:outline-none focus:border-wood"
            />
          </div>

          <button
            type="submit"
            disabled={loginMutation.isPending}
            className="w-full bg-forest text-washi py-3.5 text-xs uppercase tracking-[0.2em] hover:bg-walnut transition-colors inline-flex items-center justify-center gap-2 disabled:opacity-60"
          >
            <Lock className="w-3.5 h-3.5" />
            {loginMutation.isPending ? "Logowanie..." : "Zaloguj się do panelu"}
          </button>
        </form>

        <div className="mt-8 pt-6 border-t border-sand/60 text-center">
          <Link to="/" className="text-xs uppercase tracking-widest text-walnut/60 hover:text-wood transition-colors">
            ← Wróć na stronę Kami Sensei
          </Link>
        </div>
      </div>
    </div>
  );
};
