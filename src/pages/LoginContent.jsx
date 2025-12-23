import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ChevronLeft } from "lucide-react";
import CodeInput from "@/components/Auth/codeInput";
import SuccessMessage from "@/components/Auth/success_new_password";

const inputClassName =
  "w-full h-10 rounded-[8px] border border-[#E1E1E6] bg-white px-3 text-sm text-[#1D1D1E] placeholder:text-[#A0A0A5] focus:outline-none focus:border-[#1D1D1E]";

function LoginContent({
  sentcode,
  forget,
  newPasswordSuccess,
  codeError,
  phoneDisplayValue,
  nameValue,
  canSubmit,
  canSubmitForgot,
  isSubmitting,
  onPhoneChange,
  onNameChange,
  onLoginSubmit,
  onForgotSubmit,
  onBackToLogin,
  onCheckCode,
  onCodeChange,
}) {
  if (newPasswordSuccess) {
    return <SuccessMessage />;
  }

  const isLoginView = !sentcode && !forget;

  return (
    <div
      className={`flex w-full flex-1 bg-white text-[#1D1D1E] px-4 sm:px-6 ${
        isLoginView
          ? "items-start justify-start pt-6 sm:items-center sm:justify-center sm:pt-0"
          : "items-center justify-center"
      }`}
    >
      {sentcode ? (
        <div className="w-full max-w-90 sm:max-w-90">
          <h1 className="text-xl sm:text-[24px] font-semibold text-[#1D1D1E]">
            Confirm phone number
          </h1>
          <p className="mt-1 text-sm text-[#747479]">
            please enter the code sent your phone number
          </p>
          <div className="mt-5 sm:mt-6">
            <CodeInput length={4} codeError={codeError} onChange={onCodeChange} />
          </div>
          <div className="mt-5 flex flex-col gap-4 sm:mt-6 sm:flex-row sm:items-center sm:justify-between">
            <Link to="/" className="flex items-center text-[#E73C50]">
              <ChevronLeft />
              <span className="text-sm">Back to login</span>
            </Link>
            <Button
              onClick={onCheckCode}
              className="h-10 rounded-xl bg-[#E73C50] px-10 text-white hover:bg-[#E73C50]"
            >
              Verify
            </Button>
          </div>
        </div>
      ) : forget ? (
        <div className="w-full max-w-90 sm:max-w-90">
          <form onSubmit={onForgotSubmit} className="flex flex-col">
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
                onChange={onPhoneChange}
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
              onClick={onBackToLogin}
              className="mt-4 flex items-center justify-center text-[#E73C50]"
            >
              <ChevronLeft />
              <span className="text-sm">Back to login</span>
            </button>
          </form>
        </div>
      ) : (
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
            onSubmit={onLoginSubmit}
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
                onChange={onPhoneChange}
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
                onChange={onNameChange}
                required
                autoComplete="name"
                className={inputClassName}
              />
            </div>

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
      )}
    </div>
  );
}

export default LoginContent;
