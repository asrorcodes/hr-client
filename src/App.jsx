import { useEffect } from "react";
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
  useLocation,
} from "react-router-dom";
import Login from "./pages/Login.jsx";
import Test from "./pages/Test.jsx";
import TestIntro from "./pages/TestIntro.jsx";

const TOKEN_KEY = "access_token";
const STARTED_KEY = "test_started";
const LOGO_SRC = "/images/Logo.png";

function RequireAuth({ children }) {
  const location = useLocation();
  const token = localStorage.getItem(TOKEN_KEY);
  const from =
    location.pathname + (location.search || "") + (location.hash || "");

  if (!token) {
    return <Navigate to="/" replace state={{ from }} />;
  }

  return children;
}

function RequireStarted({ children }) {
  const started = localStorage.getItem(STARTED_KEY) === "true";
  if (!started) {
    return <Navigate to="/hi" replace />;
  }

  return children;
}

function App() {
  useEffect(() => {
    const handleBeforeUnload = (event) => {
      event.preventDefault();
      event.returnValue = "";
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, []);

  useEffect(() => {
    const handleVisibility = () => {
      if (document.visibilityState !== "hidden") {
        return;
      }
      if (!("Notification" in window)) {
        return;
      }
      if (Notification.permission === "granted") {
        new Notification("Seni vaqting ketyapti", {
          body: "Testni davom ettirasanmi?",
        });
      }
    };

    document.addEventListener("visibilitychange", handleVisibility);
    window.addEventListener("pagehide", handleVisibility);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibility);
      window.removeEventListener("pagehide", handleVisibility);
    };
  }, []);

  return (
    <BrowserRouter>
      <div className="min-h-dvh flex flex-col">
        <header className="shrink-0 border-b bg-white px-4 sm:px-0 sm:pl-20 py-4 border-[#ECECF1]">
          <div className="w-37.5">
            <img src={LOGO_SRC} alt="Mio Beauty" className="w-full" />
          </div>
        </header>
        <main className="flex-1 min-h-0 flex items-center">
          <Routes>
            <Route path="/" element={<Login />} />
            <Route
              path="/hi"
              element={
                <RequireAuth>
                  <TestIntro />
                </RequireAuth>
              }
            />
            <Route
              path="/test"
              element={
                <RequireAuth>
                  <RequireStarted>
                    <Test />
                  </RequireStarted>
                </RequireAuth>
              }
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  );
}

export default App;
