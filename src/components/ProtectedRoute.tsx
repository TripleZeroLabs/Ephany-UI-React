import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import type { ServerVersionCheck } from "../api/version";
import { Header } from "./Header";
import { Footer } from "./Footer";

type Props = { server: ServerVersionCheck };

export function ProtectedLayout({ server }: Props) {
  const { user } = useAuth();
  const location = useLocation();

  if (!user) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  return (
    <>
      <Header />
      <main className="min-h-[calc(100vh-theme(spacing.16)-theme(spacing.12))]">
        <Outlet />
      </main>
      <Footer server={server} />
    </>
  );
}
