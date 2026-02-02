import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { startUserForm } from "@/lib/api";

function TestIntro() {
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(false);
  const userName = localStorage.getItem("user_name") || "Foydalanuvchi";

  const handleStart = async () => {
    const userId = localStorage.getItem("user_id");
    const formId = localStorage.getItem("formId");

    if (!userId || !formId) {
      alert("Ma'lumotlar topilmadi. Iltimos, qaytadan kiriting.");
      return;
    }

    setIsLoading(true);

    try {
      const result = await startUserForm(userId, formId);

      if (!result.success) {
        alert(result.error || "Xatolik yuz berdi");
        setIsLoading(false);
        return;
      }

      // Save userFormId from response (Test.jsx da submitAnswer va finishTest uchun kerak)
      if (result.data?.userFormId) {
        localStorage.setItem("userFormId", result.data.userFormId);
      }

      // Backend dan test vaqti (soniyada); timer uchun saqlanadi
      if (result.data?.totalTimeSeconds != null) {
        const seconds = Number(result.data.totalTimeSeconds);
        if (!Number.isNaN(seconds) && seconds > 0) {
          localStorage.setItem("test_duration_seconds", String(Math.floor(seconds)));
        }
      }

      // Save tests data
      if (result.data?.tests) {
        localStorage.setItem("tests", JSON.stringify(result.data.tests));
      }

      // Navigate to test page
      navigate("/test", { replace: true });
    } catch (error) {
      console.error("Start test error:", error);
      alert("Xatolik yuz berdi");
      setIsLoading(false);
    }
  };

  return (
    <div className="mx-auto mt-[40%] sm:mt-0 flex w-full max-w-lg flex-col items-center justify-between text-center px-4">
      <div>
        <div className="flex flex-col items-center">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="52"
            height="36"
            viewBox="0 0 52 36"
            fill="none"
          >
            <path
              d="M44.667 0C48.7168 0.000175238 51.9998 3.28318 52 7.33301V28.667C51.9996 32.7167 48.7167 35.9998 44.667 36H7.33301C3.28329 35.9998 0.000352508 32.7167 0 28.667V7.33301C0.000176003 3.28318 3.28318 0.000176008 7.33301 0H44.667ZM35.4141 11.252C34.6331 10.4711 33.3669 10.4711 32.5859 11.252L23.333 20.5039L19.4141 16.585C18.6331 15.8043 17.3669 15.8043 16.5859 16.585C15.805 17.3659 15.8052 18.632 16.5859 19.4131L21.9189 24.7471C22.6999 25.528 23.966 25.5278 24.7471 24.7471L35.4141 14.0801C36.1949 13.299 36.1951 12.0329 35.4141 11.252Z"
              fill="#16C647"
            />
          </svg>
          <span className="mt-2 h-1 w-13.25 rounded-full bg-[#1DBF43]" />
        </div>
        <h1 className="mt-6 text-[28px] font-semibold text-[#131314] leading-[120%]">
          Hush kelibsiz, {userName}!
        </h1>
        <p className="mt-3 text-[20px] text-[#747479] sm:text-base leading-[120%]">
          Testni boshlashdan oldin, iltimos, savollarni diqqat bilan o'qing va
          eng mos javobni tanlang. Testni qayta topshirish imkoni mavjud emas.
          Testda vaqt chegarasi mavjud. Omad tilaymiz!
        </p>
      </div>
      <div className="w-full pb-6">
        <Button
          onClick={handleStart}
          disabled={isLoading}
          className="mt-6 h-10 w-full max-w-sm rounded-lg bg-[#E73C50] text-white hover:bg-[#F18A96] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isLoading ? "Yuklanmoqda..." : "Testni boshlash"}
        </Button>
      </div>
    </div>
  );
}

export default TestIntro;
