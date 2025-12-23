import { useEffect, useMemo, useRef, useState } from "react";
import { Clock, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import testData from "../data/testQuestions.json";

const END_TIME_KEY = "test_end_time";

const formatTime = (totalSeconds) => {
  const safeSeconds = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(safeSeconds / 3600);
  const minutes = Math.floor((safeSeconds % 3600) / 60);
  const seconds = safeSeconds % 60;
  const parts = [hours, minutes, seconds].map((value) =>
    String(value).padStart(2, "0")
  );
  return parts.join(":");
};

function Test() {
  const { questions = [], timeLimitSeconds } = testData;
  const durationSeconds = useMemo(() => {
    const parsed = Number(timeLimitSeconds);
    if (Number.isFinite(parsed) && parsed > 0) {
      return parsed;
    }
    return questions.length * 60;
  }, [questions.length, timeLimitSeconds]);
  const endTimeRef = useRef(null);
  const [remainingSeconds, setRemainingSeconds] = useState(() => {
    const now = Date.now();
    const storedEnd = Number(localStorage.getItem(END_TIME_KEY));
    const durationMs = durationSeconds * 1000;
    const storedValid = Number.isFinite(storedEnd) && storedEnd > now;
    const endTime = storedValid ? storedEnd : now + durationMs;

    if (!storedValid) {
      localStorage.setItem(END_TIME_KEY, String(endTime));
    }
    endTimeRef.current = endTime;
    return Math.max(0, Math.ceil((endTime - now) / 1000));
  });
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedIndex, setSelectedIndex] = useState(null);
  const [skipConfirmVisible, setSkipConfirmVisible] = useState(false);
  const [skipConfirmOpen, setSkipConfirmOpen] = useState(false);
  const question = questions[currentIndex];

  useEffect(() => {
    let timerId = null;
    const tick = () => {
      const endTime = endTimeRef.current;
      if (!endTime) {
        return;
      }
      const next = Math.max(0, Math.ceil((endTime - Date.now()) / 1000));
      setRemainingSeconds(next);
      if (next <= 0) {
        if (timerId) {
          clearInterval(timerId);
        }
      }
    };

    timerId = setInterval(tick, 1000);
    tick();
    return () => {
      if (timerId) {
        clearInterval(timerId);
      }
    };
  }, [durationSeconds]);

  const handleSkip = () => {
    if (currentIndex >= questions.length - 1) {
      return;
    }
    setSelectedIndex(null);
    setCurrentIndex((prev) => prev + 1);
  };

  const handleSkipRequest = () => {
    if (currentIndex >= questions.length - 1 || selectedIndex !== null) {
      return;
    }
    setSkipConfirmVisible(true);
    requestAnimationFrame(() => setSkipConfirmOpen(true));
  };

  const handleSkipConfirm = () => {
    setSkipConfirmOpen(false);
    setTimeout(() => setSkipConfirmVisible(false), 180);
    handleSkip();
  };

  const handleNext = () => {
    if (selectedIndex === null || currentIndex >= questions.length - 1) {
      return;
    }
    setSelectedIndex(null);
    setCurrentIndex((prev) => prev + 1);
  };

  return (
    <div className="relative h-full w-full">
      <div
        className={`fixed right-4 sm:right-20 top-5.5 z-10 flex items-center gap-1 rounded-[6px] px-2 py-1 ${
          remainingSeconds <= 180
            ? "bg-[#FDECEE] text-[#E73C50]"
            : "bg-[#E8F9ED] text-[#16C647]"
        }`}
      >
        <Clock className="h-4 w-4" />
        <span className="leading-5">{formatTime(remainingSeconds)}</span>
      </div>

      <div className="mx-auto flex h-full w-full max-w-3xl items-start justify-start px-4 pb-24 pt-6">
        <div className="w-full bg-white p-0 sm:rounded-2xl sm:border sm:border-[#ECECEE] sm:p-6">
          <div className="text-[20px] sm:text-[24px] font-semibold leading-[120%] text-[#131314]">
            Savol {currentIndex + 1}/{questions.length || 0}
          </div>
          {question ? (
            <>
              <p className="mt-2 sm:text-[14px] leading-5 text-[#131314]">
                {currentIndex + 1}. {question.question}
              </p>
              <div className="mt-4 space-y-3">
                {question.options.map((option, index) => {
                  const isSelected = selectedIndex === index;
                  return (
                    <label
                      key={`${question.id}-${index}`}
                      className="flex w-full cursor-pointer items-center gap-3 text-sm"
                    >
                      <input
                        type="radio"
                        name={`question-${question.id}`}
                        checked={isSelected}
                        onChange={() => setSelectedIndex(index)}
                        className="sr-only"
                      />

                      <span
                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                          isSelected ? "border-[#E73C50]" : "border-[#CDCDD4]"
                        }`}
                      >
                        <span
                          className={`h-2.5 w-2.5 rounded-full bg-[#E73C50] ${
                            isSelected ? "opacity-100" : "opacity-0"
                          }`}
                        />
                      </span>

                      <span
                        className="flex-1 px-3 py-2.5 text-[14px] leading-4 text-[#131314]
               border border-[#CDCDD4] rounded-lg"
                      >
                        {option}
                      </span>
                    </label>
                  );
                })}
              </div>
            </>
          ) : (
            <p className="mt-2 text-sm text-[#747479]">Savollar topilmadi.</p>
          )}

          <div className="mt-6">
            <div className="fixed inset-x-0 bottom-0 z-10 flex items-center justify-between gap-1 bg-white px-4 pb-4 pt-3 sm:static sm:inset-auto sm:bottom-auto sm:z-auto sm:bg-transparent sm:px-0 sm:pb-0 sm:pt-0 sm:justify-end">
              <Button
                type="button"
                onClick={handleSkipRequest}
                disabled={selectedIndex !== null}
                className={`h-8 rounded-lg text-sm px-4 shadow-none ${
                  selectedIndex !== null
                    ? "bg-[#F1F1F4] text-[#B3B3BA] cursor-not-allowed"
                    : "bg-[#FBE9EC] text-[#E73C50] hover:bg-[#FBE9EC] focus:bg-[#F5B1B9] cursor-pointer"
                }`}
              >
                O'tkazib yuborish
              </Button>
              <Button
                type="button"
                onClick={handleNext}
                disabled={selectedIndex === null}
                className={`h-8 text-sm flex gap-1 items-center rounded-lg px-4 disabled:opacity-100 shadow-none cursor-pointer ${
                  selectedIndex === null
                    ? "bg-[#F1F1F4] text-[#B3B3BA] "
                    : "bg-[#E73C50] text-white hover:bg-[#F18A96] hover:text-[#FFFFFF] focus:bg-[#B93040] focus:text-[#FFFFFF]"
                }`}
              >
                <span>Keyingi savol</span>
                <ChevronRight />
              </Button>
            </div>
          </div>
        </div>
      </div>

      {skipConfirmVisible ? (
        <div
          className={`fixed inset-0 z-20 flex items-end justify-center px-4 pb-6 transition-opacity duration-150 sm:items-center sm:pb-0 ${
            skipConfirmOpen ? "bg-black/40 opacity-100" : "bg-black/0 opacity-0"
          }`}
        >
          <div
            className={`w-full max-w-md rounded-2xl bg-white p-5 text-center shadow-xl transition-all duration-150 sm:p-6 ${
              skipConfirmOpen
                ? "translate-y-0 opacity-100"
                : "translate-y-2 opacity-0"
            }`}
          >
            <div className="mx-auto flex h-7 w-7 items-center justify-center rounded-full border border-[#1D1D1E] text-xs font-semibold">
              i
            </div>
            <h2 className="mt-3 text-base font-semibold text-[#1D1D1E]">
              Savolni o'tkazishga aminmisiz?
            </h2>
            <p className="mt-1 text-sm text-[#747479]">
              Savolni o'tkazganingizdan so'ng uni orqaga qaytarish imkoni
              bo'lmaydi
            </p>
            <div className="mt-5 flex h-11 items-center justify-between gap-1">
              <Button
                type="button"
                onClick={() => {
                  setSkipConfirmOpen(false);
                  setTimeout(() => setSkipConfirmVisible(false), 180);
                }}
                className="bg-white flex-1 h-full text-sm font-medium text-[#747479]"
              >
                Bekor qilish
              </Button>
              <Button
                type="button"
                onClick={handleSkipConfirm}
                className="flex-1 h-full rounded-lg bg-[#E73C50] text-white hover:bg-[#E73C50]"
              >
                O'tkazish
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

export default Test;
