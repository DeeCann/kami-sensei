import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MotionConfig } from "framer-motion";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { Toaster } from "sonner";
import { AdminLayout } from "./components/admin/AdminLayout";
import { BooksyProvider } from "./components/Booksy/BooksyProvider";
import { ContactProvider } from "./components/Contact/ContactProvider";
import { AdminCategories } from "./pages/admin/AdminCategories";
import { AdminDashboard } from "./pages/admin/AdminDashboard";
import { AdminLogin } from "./pages/admin/AdminLogin";
import { AdminTrainingEditor } from "./pages/admin/AdminTrainingEditor";
import { AdminTrainings } from "./pages/admin/AdminTrainings";
import { AdminUsers } from "./pages/admin/AdminUsers";
import Home from "./pages/Home";
import NotFound from "./pages/NotFound";
import PrivacyPolicy from "./pages/PrivacyPolicy";
import TrainingDetail from "./pages/TrainingDetail";
import TrainingsCatalog from "./pages/TrainingsCatalog";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 60_000,
    },
  },
});

const App = () => (
  <MotionConfig reducedMotion="user">
    <QueryClientProvider client={queryClient}>
      <BooksyProvider>
        <BrowserRouter
          basename={import.meta.env.BASE_URL}
          future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
        >
          <ContactProvider>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/trainings" element={<TrainingsCatalog />} />
              <Route path="/trainings/:slug" element={<TrainingDetail />} />
              <Route path="/privacy-policy" element={<PrivacyPolicy />} />
              <Route path="/polityka-prywatnosci" element={<PrivacyPolicy />} />
              <Route path="/admin/login" element={<AdminLogin />} />
              <Route path="/admin" element={<AdminLayout />}>
                <Route index element={<AdminDashboard />} />
                <Route path="categories" element={<AdminCategories />} />
                <Route path="trainings" element={<AdminTrainings />} />
                <Route path="trainings/:id" element={<AdminTrainingEditor />} />
                <Route path="users" element={<AdminUsers />} />
              </Route>
              <Route path="*" element={<NotFound />} />
            </Routes>
          </ContactProvider>
        </BrowserRouter>
      </BooksyProvider>
      <Toaster position="bottom-right" />
    </QueryClientProvider>
  </MotionConfig>
);

export default App;
