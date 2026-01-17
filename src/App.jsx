import { BrowserRouter, Route, Routes } from "react-router-dom";
import Login from "./pages/Login.jsx";
import Test from "./pages/Test.jsx";
import TestIntro from "./pages/TestIntro.jsx";
import TestDone from "./pages/TestDone.jsx";

const LOGO_SRC = "/images/Logo.png";

function App() {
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
            <Route path="/hi" element={<TestIntro />} />
            <Route path="/test" element={<Test />} />
            <Route path="/done" element={<TestDone />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  );
}

export default App;
