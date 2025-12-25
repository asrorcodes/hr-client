import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import LoginContent from "./LoginContent.jsx";

const TOKEN_KEY = "access_token";
const STARTED_KEY = "test_started";
const END_TIME_KEY = "test_end_time";
const DONE_KEY = "test_done";
const PHONE_PREFIX = "+998";
const PHONE_DIGITS = 9;

const normalizePhoneDigits = (value) => {
  const digits = value.replace(/\D/g, "");
  const withoutPrefix = digits.startsWith("998") ? digits.slice(3) : digits;
  return withoutPrefix.slice(0, PHONE_DIGITS);
};

function Login({ onLogin, isAuthed }) {
  const navigate = useNavigate();
  const [phoneDigits, setPhoneDigits] = useState("");
  const [nameValue, setNameValue] = useState("");
  const [forget, setForget] = useState(false);
  const [sentcode, setSendcode] = useState(false);
  const [code, setCode] = useState("");
  const [codeError, setCodeError] = useState(false);
  const [new_password_success, setNewPasswordSuccess] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isPhoneValid = phoneDigits.length === PHONE_DIGITS;
  const canSubmit = Boolean(isPhoneValid && nameValue.trim());
  const canSubmitForgot = isPhoneValid;
  const phoneDisplayValue = phoneDigits
    ? `${PHONE_PREFIX} ${phoneDigits}`
    : PHONE_PREFIX;
  const phoneNumber = `${PHONE_PREFIX}${phoneDigits}`;

  useEffect(() => {
    const storedToken = localStorage.getItem(TOKEN_KEY);
    const hasAuth = Boolean(storedToken || isAuthed);
    const started = localStorage.getItem(STARTED_KEY) === "true";
    const done = localStorage.getItem(DONE_KEY) === "true";

    if (hasAuth && done) {
      navigate("/done", { replace: true });
      return;
    }
    if (hasAuth && started) {
      navigate("/test", { replace: true });
      return;
    }
    if (hasAuth) {
      navigate("/hi", { replace: true });
    }
  }, [isAuthed, navigate]);

  useEffect(() => {
    const root = document.documentElement;

    const updateKeyboardOffset = () => {
      const viewport = window.visualViewport;
      if (!viewport) {
        root.style.setProperty("--keyboard-offset", "0px");
        return;
      }

      const offset = Math.max(
        0,
        window.innerHeight - viewport.height - viewport.offsetTop
      );
      root.style.setProperty("--keyboard-offset", `${offset}px`);
    };

    updateKeyboardOffset();

    const viewport = window.visualViewport;
    if (viewport) {
      viewport.addEventListener("resize", updateKeyboardOffset);
      viewport.addEventListener("scroll", updateKeyboardOffset);
    } else {
      window.addEventListener("resize", updateKeyboardOffset);
    }

    return () => {
      root.style.removeProperty("--keyboard-offset");
      if (viewport) {
        viewport.removeEventListener("resize", updateKeyboardOffset);
        viewport.removeEventListener("scroll", updateKeyboardOffset);
      } else {
        window.removeEventListener("resize", updateKeyboardOffset);
      }
    };
  }, []);

  const handlePhoneChange = (event) => {
    const nextDigits = normalizePhoneDigits(event.target.value);
    setPhoneDigits(nextDigits);
  };

  const handleLoginSubmit = async (event) => {
    event.preventDefault();
    if (!isPhoneValid || isSubmitting) {
      return;
    }

    setIsSubmitting(true);
    await new Promise((resolve) => {
      if (typeof requestAnimationFrame === "function") {
        requestAnimationFrame(resolve);
      } else {
        setTimeout(resolve, 0);
      }
    });

    const trimmedName = nameValue.trim();
    localStorage.setItem("user_phone", phoneNumber);
    localStorage.setItem("user_name", trimmedName);

    let ok = true;
    try {
      ok = onLogin
        ? await Promise.resolve(onLogin(phoneNumber, trimmedName, false))
        : true;
    } catch (error) {
      ok = false;
    }

    if (ok) {
      localStorage.setItem(TOKEN_KEY, "demo-access-token");
      localStorage.removeItem(STARTED_KEY);
      localStorage.removeItem(END_TIME_KEY);
      const done = localStorage.getItem(DONE_KEY) === "true";
      navigate(done ? "/done" : "/hi", { replace: true });
      return;
    }

    setIsSubmitting(false);
  };

  const handleForgotSubmit = (event) => {
    event.preventDefault();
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

  return (
    <LoginContent
      sentcode={sentcode}
      forget={forget}
      newPasswordSuccess={new_password_success}
      codeError={codeError}
      phoneDisplayValue={phoneDisplayValue}
      nameValue={nameValue}
      canSubmit={canSubmit}
      canSubmitForgot={canSubmitForgot}
      isSubmitting={isSubmitting}
      onPhoneChange={handlePhoneChange}
      onNameChange={(event) => setNameValue(event.target.value)}
      onLoginSubmit={handleLoginSubmit}
      onForgotSubmit={handleForgotSubmit}
      onBackToLogin={() => setForget(false)}
      onCheckCode={CheckCode}
      onCodeChange={setCode}
    />
  );
}

export default Login;
