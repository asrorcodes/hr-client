import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ChevronLeft } from "lucide-react";
import CodeInput from "@/components/Auth/codeInput";
import SuccessMessage from "@/components/Auth/success_new_password";

const TOKEN_KEY = "access_token";
const PHONE_PREFIX = "+998";
const PHONE_DIGITS = 9;

const normalizePhoneDigits = (value) => {
  const digits = value.replace(/\D/g, "");
  const withoutPrefix = digits.startsWith("998") ? digits.slice(3) : digits;
  return withoutPrefix.slice(0, PHONE_DIGITS);
};

function PageShell({ children }) {
  return (
    <div className="flex w-full flex-1 items-center justify-center bg-white text-[#1D1D1E] px-4 sm:px-6">
      {children}
    </div>
  );
}

function Login({ onLogin, isAuthed }) {
  const navigate = useNavigate();
  const [phoneDigits, setPhoneDigits] = useState("");
  const [nameValue, setNameValue] = useState("");
  const [toast, setToast] = useState(null);
  const [forget, setForget] = useState(false);
  const [sentcode, setSendcode] = useState(false);
  const [code, setCode] = useState("");
  const [codeError, setCodeError] = useState(false);
  const [new_password_success, setNewPasswordSuccess] = useState(false);

  const inputClassName =
    "w-full h-10 rounded-[8px] border border-[#E1E1E6] bg-white px-3 text-sm text-[#1D1D1E] placeholder:text-[#A0A0A5] focus:outline-none focus:border-[#1D1D1E]";
  const isPhoneValid = phoneDigits.length === PHONE_DIGITS;
  const canSubmit = Boolean(isPhoneValid && nameValue.trim());
  const canSubmitForgot = isPhoneValid;
  const phoneDisplayValue = phoneDigits
    ? `${PHONE_PREFIX} ${phoneDigits}`
    : PHONE_PREFIX;
  const phoneNumber = `${PHONE_PREFIX}${phoneDigits}`;

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [toast]);

  useEffect(() => {
    const storedToken = localStorage.getItem(TOKEN_KEY);
    if (storedToken || isAuthed) {
      navigate("/test", { replace: true });
    }
  }, [isAuthed, navigate]);

  const handlePhoneChange = (event) => {
    const nextDigits = normalizePhoneDigits(event.target.value);
    setPhoneDigits(nextDigits);
  };

  const handleLoginSubmit = (e) => {
    e.preventDefault();
    if (!isPhoneValid) {
      return;
    }

    localStorage.setItem("user_phone", phoneNumber);
    localStorage.setItem("user_name", nameValue.trim());
    const ok = onLogin ? onLogin(phoneNumber, nameValue.trim(), false) : true;
    if (ok) {
      localStorage.setItem(TOKEN_KEY, "demo-access-token");
      setToast({ type: "success", message: "Sign-in successful!" });
      navigate("/test", { replace: true });
    } else {
      setToast({ type: "error", message: "Error occurred!" });
    }
  };

  const handleForgotSubmit = (e) => {
    e.preventDefault();
    if (!isPhoneValid) {
      return;
    }
    setSendcode(true);
  };

  const CheckCode = () => {
    if (code === "1234") {
      setSendcode(false);
      setNewPasswordSuccess(true);
    } else {
      setCodeError("Incorrect code");
    }
  };

  if (new_password_success) {
    return <SuccessMessage />;
  }

  if (sentcode) {
    return (
      <PageShell>
        <div className="w-full max-w-90 sm:max-w-90">
          <h1 className="text-xl sm:text-[24px] font-semibold text-[#1D1D1E]">
            Confirm phone number
          </h1>
          <p className="mt-1 text-sm text-[#747479]">
            please enter the code sent your phone number
          </p>
          <div className="mt-5 sm:mt-6">
            <CodeInput length={4} codeError={codeError} onChange={setCode} />
          </div>
          <div className="mt-5 flex flex-col gap-4 sm:mt-6 sm:flex-row sm:items-center sm:justify-between">
            <Link to="/" className="flex items-center text-[#E73C50]">
              <ChevronLeft />
              <span className="text-sm">Back to login</span>
            </Link>
            <Button
              onClick={() => CheckCode()}
              className="h-10 rounded-xl bg-[#E73C50] px-10 text-white hover:bg-[#E73C50]"
            >
              Verify
            </Button>
          </div>
        </div>
      </PageShell>
    );
  }

  if (forget) {
    return (
      <PageShell>
        <div className="w-full max-w-90 sm:max-w-90">
          <form onSubmit={handleForgotSubmit} className="flex flex-col">
            <h1 className="text-xl sm:text-[24px] font-semibold text-[#1D1D1E]">
              Forgot password
            </h1>
            <p className="mt-1 text-sm text-[#747479]">
              Enter the phone number you used to register with the system. We
              will send you an OTP.
            </p>
            <div className="mt-5 sm:mt-6 flex flex-col gap-1.5">
              <label htmlFor="login" className="text-sm font-medium">
                Phone number
              </label>
              <input
                id="login"
                name="login"
                type="tel"
                placeholder="+998"
                value={phoneDisplayValue}
                onChange={handlePhoneChange}
                required
                inputMode="numeric"
                autoComplete="tel"
                className={inputClassName}
              />
            </div>

            <Button
              type="submit"
              disabled={!canSubmitForgot}
              className="mt-4 h-10 w-full rounded-xl bg-[#E73C50] text-white hover:bg-[#E73C50] disabled:opacity-60 disabled:cursor-not-allowed"
            >
              Submit
            </Button>
            <button
              type="button"
              onClick={() => setForget(false)}
              className="mt-4 flex items-center justify-center text-[#E73C50]"
            >
              <ChevronLeft />
              <span className="text-sm">Back to login</span>
            </button>
          </form>
        </div>
      </PageShell>
    );
  }

  return (
    <PageShell>
      <section className="relative w-full max-w-90 sm:max-w-90">
        {toast && (
          <div
            className={`fixed bottom-5 right-5 px-4 py-2 rounded-md shadow-md text-white text-sm transition-all ${
              toast.type === "success" ? "bg-green-500" : "bg-red-500"
            }`}
          >
            {toast.type === "success" ? "OK: " : "Error: "} {toast.message}
          </div>
        )}

        <div className="mb-4 sm:mb-6">
          <h1 className="text-2xl sm:text-[32px] leading-[120%] font-semibold text-[#1D1D1E]">
            Hush kelibsiz!
          </h1>
          <p className="text-sm text-[#747479]">
            Iltimos ma'lumotlaringizni kiriting
          </p>
        </div>

        <form
          onSubmit={handleLoginSubmit}
          className="flex flex-col gap-3 sm:gap-4"
        >
          <div className="flex flex-col gap-1.5">
            <label htmlFor="phone" className="text-sm font-medium">
              Telefon raqamingiz
            </label>
            <input
              id="phone"
              name="phone"
              type="tel"
              placeholder="+998 91 234 56 78"
              value={phoneDisplayValue}
              onChange={handlePhoneChange}
              required
              inputMode="numeric"
              autoComplete="tel"
              className={inputClassName}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="name" className="text-sm font-medium">
              Ism & Familiyangizni kiriting
            </label>
            <input
              id="name"
              type="text"
              name="name"
              placeholder="Ism & Familiyangizni kiriting"
              value={nameValue}
              onChange={(e) => setNameValue(e.target.value)}
              required
              autoComplete="name"
              className={inputClassName}
            />
          </div>

          <Button
            type="submit"
            disabled={!canSubmit}
            className={`mt-2 h-10 w-full rounded-lg text-sm font-semibold shadow-none disabled:opacity-100 ${
              canSubmit
                ? "bg-[#E73C50] text-white hover:bg-[#F18A96] cursor-pointer"
                : "bg-[#F1F1F4] text-[#B3B3BA] hover:bg-[#F1F1F4]"
            }`}
          >
            Davom etish
          </Button>
        </form>
      </section>
    </PageShell>
  );
}

export default Login;
