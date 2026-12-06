import { useState } from "react";
import { supabase } from "./supabaseClient";
import { useAuth } from "./context/auth-context";
import { useTasks } from "./hooks/useTasks";
import AuthPage from "./pages/AuthPage";
import Dashboard from "./pages/Dashboard";
import Calendar from "./pages/Calendar";
import Profile from "./pages/Profile";
import Layout from "./components/Layout";
import Toasts from "./components/Toasts";

export default function App() {
  const { user, loading } = useAuth();
  const [view, setView] = useState("dashboard");
  // one shared task list for Dashboard, Calendar and Profile
  const taskState = useTasks(user);

  if (loading) {
    return (
      <div className="splash">
        <div className="spinner" aria-label="Loading" />
      </div>
    );
  }

  // Not signed in -> login / register
  if (!user) return <AuthPage />;

  async function handleLogout() {
    await supabase.auth.signOut();
    setView("dashboard");
  }

  let page;
  if (view === "calendar") page = <Calendar taskState={taskState} />;
  else if (view === "profile") page = <Profile user={user} taskState={taskState} />;
  else page = <Dashboard user={user} taskState={taskState} />;

  return (
    <Layout view={view} onNavigate={setView} onLogout={handleLogout}>
      {page}
      <Toasts
        notice={taskState.notice}
        error={taskState.error}
        onCloseError={taskState.clearError}
      />
    </Layout>
  );
}
