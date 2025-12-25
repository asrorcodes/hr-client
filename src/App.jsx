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
import TestDone from "./pages/TestDone.jsx";

const TOKEN_KEY = "access_token";
const STARTED_KEY = "test_started";
const DONE_KEY = "test_done";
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

function RequireNotDone({ children }) {
  const done = localStorage.getItem(DONE_KEY) === "true";
  if (done) {
    return <Navigate to="/done" replace />;
  }

  return children;
}

function RequireDone({ children }) {
  const done = localStorage.getItem(DONE_KEY) === "true";
  if (!done) {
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
        <main className="flex-1 min-h-0 flex align-start sm:items-center">
          <Routes>
            <Route path="/" element={<Login />} />
            <Route
              path="/hi"
              element={
                <RequireAuth>
                  <RequireNotDone>
                    <TestIntro />
                  </RequireNotDone>
                </RequireAuth>
              }
            />
            <Route
              path="/test"
              element={
                <RequireAuth>
                  <RequireNotDone>
                    <RequireStarted>
                      <Test />
                    </RequireStarted>
                  </RequireNotDone>
                </RequireAuth>
              }
            />
            <Route
              path="/done"
              element={
                <RequireAuth>
                  <RequireDone>
                    <TestDone />
                  </RequireDone>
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
