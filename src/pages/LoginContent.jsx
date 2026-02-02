import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { registerClient, getForms } from "@/lib/api";

const inputClassName =
  "w-full h-10 rounded-[8px] border border-[#E1E1E6] bg-white px-3 text-sm text-[#1D1D1E] placeholder:text-[#A0A0A5] focus:outline-none focus:border-[#1D1D1E]";

const PHONE_PREFIX = "+998";
const PHONE_DIGITS = 9;

const normalizePhoneDigits = (value) => {
  const digits = value.replace(/\D/g, "");
  const withoutPrefix = digits.startsWith("998") ? digits.slice(3) : digits;
  return withoutPrefix.slice(0, PHONE_DIGITS);
};

function LoginContent() {
  const navigate = useNavigate();
  const [phoneDigits, setPhoneDigits] = useState("");
  const [nameValue, setNameValue] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [loginError, setLoginError] = useState("");

  const isPhoneValid = phoneDigits.length === PHONE_DIGITS;
  const canSubmit = Boolean(isPhoneValid && nameValue.trim());
  const phoneDisplayValue = phoneDigits
    ? `${PHONE_PREFIX} ${phoneDigits}`
    : PHONE_PREFIX;

  const handlePhoneChange = (event) => {
    const nextDigits = normalizePhoneDigits(event.target.value);
    setPhoneDigits(nextDigits);
    if (loginError) {
      setLoginError("");
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!canSubmit || isSubmitting) {
      return;
    }

    setIsSubmitting(true);
    setLoginError("");

    const trimmedName = nameValue.trim();
    const phoneNumber = `998${phoneDigits}`; // API ga 998XXXXXXXXX formatida yuboriladi

    // Call API
    const result = await registerClient(phoneNumber, trimmedName);

    if (!result.success) {
      setLoginError(result.error || "Xatolik yuz berdi");
      setIsSubmitting(false);
      return;
    }

    // Save userId from response
    if (result.data?.userId) {
      localStorage.setItem("user_id", result.data.userId);
    }



    // Login dan so'ng getForms chaqiriladi, response'dagi birinchi formaning id si formId ga saqlanadi
    const formsResult = await getForms();
    if (formsResult.success && formsResult.data && formsResult.data.length > 0) {
      const firstForm = formsResult.data[0];
      const formId = firstForm?.id != null ? String(firstForm.id) : "";
      if (formId) {
        localStorage.setItem("formId", formId);
      }
    }

    // Navigate to next page
    navigate("/hi", { replace: true });
  };

  return (
    <div className="flex w-full flex-1 bg-white text-[#1D1D1E] px-4 sm:px-6 items-start justify-start pt-6 sm:items-center sm:justify-center sm:pt-0">
      <section className="relative w-full max-w-90 sm:max-w-90">
        <div className="mb-4 sm:mb-6">
          <h1 className="text-2xl sm:text-[32px] leading-[120%] font-semibold text-[#1D1D1E]">
            Hush kelibsiz!
          </h1>
          <p className="text-sm text-[#747479]">
            Iltimos ma'lumotlaringizni kiriting
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="flex flex-col gap-3 sm:gap-4 pb-24 sm:pb-0"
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

          {loginError && (
            <div className="rounded-lg bg-[#FDECEE] border border-[#E73C50] px-3 py-2">
              <p className="text-sm text-[#E73C50]">{loginError}</p>
            </div>
          )}

          <div
            className="mt-2 fixed inset-x-0 bottom-0 px-4 sm:static sm:px-0"
            style={{
              bottom: "var(--keyboard-offset, 0px)",
              paddingBottom: "calc(16px + env(safe-area-inset-bottom))",
            }}
          >
            <div className="mx-auto w-full max-w-90 sm:max-w-none">
              <Button
                type="submit"
                disabled={!canSubmit || isSubmitting}
                className={`relative h-10 w-full rounded-lg text-sm font-semibold shadow-none disabled:opacity-100 ${
                  isSubmitting
                    ? "bg-[#0000000D] text-transparent hover:bg-[#0000000D] cursor-wait"
                    : canSubmit
                    ? "bg-[#E73C50] text-white hover:bg-[#F18A96] cursor-pointer"
                    : "bg-[#F1F1F4] text-[#B3B3BA] hover:bg-[#F1F1F4]"
                }`}
              >
                <span className={isSubmitting ? "opacity-0" : ""}>
                  Davom etish
                </span>
                {isSubmitting && (
                  <span className="absolute inset-0 flex items-center justify-center">
                    <span className="h-5 w-5 animate-spin rounded-full border-2 border-[#B3B3BA] border-t-transparent" />
                  </span>
                )}
              </Button>
            </div>
          </div>
        </form>
      </section>
    </div>
  );
}

export default LoginContent;
