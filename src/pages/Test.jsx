import { useState, useMemo, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { Check, Clock, ChevronRight, Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import { submitAnswer, finishTest } from "@/lib/api";

function Test() {
  const navigate = useNavigate();
  
  // Get tests from localStorage
  const tests = useMemo(() => {
    try {
      const storedTests = localStorage.getItem("tests");
      if (storedTests) {
        const parsed = JSON.parse(storedTests);
        return Array.isArray(parsed) ? parsed : [];
      }
    } catch (error) {
      console.error("Error parsing tests from localStorage:", error);
    }
    return [];
  }, []);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedIndex, setSelectedIndex] = useState(null);
  const [skipConfirmVisible, setSkipConfirmVisible] = useState(false);
  const [skipConfirmOpen, setSkipConfirmOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [remainingSeconds, setRemainingSeconds] = useState(1800); // Default 30 minutes
  const timerIntervalRef = useRef(null);
  const startTimeRef = useRef(null);

  // Get current test/question from tests array
  const currentTest = tests[currentIndex] || null;
  const question = currentTest?.question;
  const variants = currentTest?.variants || [];
  
  const isLastQuestion = tests.length > 0 && currentIndex === tests.length - 1;

  // Initialize timer when component mounts
  useEffect(() => {
    const TEST_START_TIME_KEY = "test_start_time";
    const TEST_DURATION_KEY = "test_duration_seconds";
    
    // Get or set start time
    const storedStartTime = localStorage.getItem(TEST_START_TIME_KEY);
    const storedDuration = localStorage.getItem(TEST_DURATION_KEY);
    // Backend dan totalTimeSeconds (soniyada) TestIntro da saqlanadi; yo'q bo'lsa default 30 minut
    const duration = storedDuration ? parseInt(storedDuration, 10) : 1800;
    const validDuration = Number.isFinite(duration) && duration > 0 ? duration : 1800;
    
    let startTime;
    if (storedStartTime) {
      startTime = parseInt(storedStartTime, 10);
    } else {
      startTime = Date.now();
      localStorage.setItem(TEST_START_TIME_KEY, String(startTime));
      localStorage.setItem(TEST_DURATION_KEY, String(validDuration));
    }
    
    startTimeRef.current = startTime;

    // Calculate initial remaining time (duration backend dan - totalTimeSeconds, soniyada)
    const updateRemainingTime = () => {
      const now = Date.now();
      const elapsedSeconds = Math.floor((now - startTime) / 1000);
      const remaining = Math.max(0, validDuration - elapsedSeconds);
      setRemainingSeconds(remaining);
      
      return remaining;
    };

    // Update immediately
    const initialRemaining = updateRemainingTime();
    
    if (initialRemaining <= 0) {
      // Time already expired - finish test immediately
      const userFormId = localStorage.getItem("userFormId");
      if (userFormId) {
        finishTest(userFormId).then((result) => {
          if (result.success && result.data) {
            localStorage.setItem("testResult", JSON.stringify(result.data));
          }
          navigate("/done", { replace: true });
        });
      }
      return;
    }

    // Set up interval to update timer every second
    timerIntervalRef.current = setInterval(() => {
      const remaining = updateRemainingTime();
      
      if (remaining <= 0) {
        // Time expired - finish test
        if (timerIntervalRef.current) {
          clearInterval(timerIntervalRef.current);
          timerIntervalRef.current = null;
        }
        
        const userFormId = localStorage.getItem("userFormId");
        if (userFormId) {
          finishTest(userFormId).then((result) => {
            if (result.success && result.data) {
              localStorage.setItem("testResult", JSON.stringify(result.data));
            }
            navigate("/done", { replace: true });
          });
        }
      }
    }, 1000);

    // Cleanup on unmount
    return () => {
      if (timerIntervalRef.current) {
        clearInterval(timerIntervalRef.current);
        timerIntervalRef.current = null;
      }
    };
  }, []); // Run only on mount

  const formatTime = (totalSeconds) => {
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    return [hours, minutes, seconds].map((v) => String(v).padStart(2, "0")).join(":");
  };

  const handleAnswerSelect = (index) => {
    setSelectedIndex(index);
  };

  const handleNext = async () => {
    if (selectedIndex === null || !question || !currentTest) {
      return;
    }

    if (isSubmitting) {
      return;
    }

    setIsSubmitting(true);

    // Get selected variant text
    const selectedVariant = variants[selectedIndex];
    if (!selectedVariant || !selectedVariant.variantText) {
      setIsSubmitting(false);
      return;
    }

    const userFormId = localStorage.getItem("userFormId");
    if (!userFormId) {
      alert("Ma'lumotlar topilmadi. Iltimos, qaytadan kiriting.");
      setIsSubmitting(false);
      return;
    }

    const testId = currentTest.testId;
    const userAnswer = selectedVariant.variantText;

    // Submit answer
    const result = await submitAnswer(testId, userFormId, userAnswer, 1);

    if (!result.success) {
      console.error("Submit answer error:", result.error);
      // Continue anyway to next question
    }

    setIsSubmitting(false);
    setSelectedIndex(null);

    // Move to next question or finish
    if (currentIndex < tests.length - 1) {
      setCurrentIndex((prev) => prev + 1);
    } else {
      // Last question - finish test
      await handleFinish();
    }
  };

  const handleFinish = async () => {
    const userFormId = localStorage.getItem("userFormId");
    if (!userFormId) {
      alert("Ma'lumotlar topilmadi. Iltimos, qaytadan kiriting.");
      return;
    }

    setIsSubmitting(true);

    const result = await finishTest(userFormId);

    if (!result.success) {
      alert(result.error || "Xatolik yuz berdi");
      setIsSubmitting(false);
      return;
    }

    // Save results to localStorage
    if (result.data) {
      localStorage.setItem("testResult", JSON.stringify(result.data));
    }

    // Navigate to done page
    navigate("/done", { replace: true });
  };

  const handleSkipRequest = () => {
    if (selectedIndex !== null || !question) {
      return;
    }
    setSkipConfirmVisible(true);
    requestAnimationFrame(() => setSkipConfirmOpen(true));
  };

  const handleSkipConfirm = async () => {
    const userFormId = localStorage.getItem("userFormId");
    const currentTestForSkip = tests[currentIndex];

    if (userFormId && currentTestForSkip?.testId) {
      setIsSubmitting(true);
      await submitAnswer(
        currentTestForSkip.testId,
        userFormId,
        null, // userAnswer = null (o'tkazib yuborish)
        1
      );
      setIsSubmitting(false);
    }

    setSkipConfirmOpen(false);
    setTimeout(() => setSkipConfirmVisible(false), 180);
    setSelectedIndex(null);

    if (currentIndex < tests.length - 1) {
      setCurrentIndex((prev) => prev + 1);
    } else {
      await handleFinish();
    }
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
            Savol {currentIndex + 1}/{tests.length || 0}
          </div>
          {question ? (
            <>
              <p className="mt-2 sm:text-[14px] leading-5 text-[#131314]">
                {currentIndex + 1}. {question.questionText}
              </p>
              {question.details && (
                <p className="mt-1 text-xs text-[#747479]">{question.details}</p>
              )}
              <div className="mt-4 space-y-3">
                {variants.map((variant, index) => {
                  const isSelected = selectedIndex === index;
                  return (
                    <label
                      key={`${variant.id || index}-${currentIndex}`}
                      className="flex w-full cursor-pointer items-center gap-3 text-sm"
                    >
                      <input
                        type="radio"
                        name={`question-${question.id || currentIndex}`}
                        checked={isSelected}
                        onChange={() => handleAnswerSelect(index)}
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

                      <span className="flex-1 px-3 py-2.5 text-[14px] leading-4 text-[#131314] border border-[#CDCDD4] rounded-lg">
                        {variant.variantText}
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
                disabled={selectedIndex === null || isSubmitting}
                className={`h-8 text-sm flex gap-1 items-center rounded-lg px-4 disabled:opacity-100 shadow-none cursor-pointer ${
                  selectedIndex === null || isSubmitting
                    ? "bg-[#F1F1F4] text-[#B3B3BA] "
                    : "bg-[#E73C50] text-white hover:bg-[#F18A96] hover:text-[#FFFFFF] focus:bg-[#B93040] focus:text-[#FFFFFF]"
                }`}
              >
                <span>
                  {isSubmitting
                    ? "Yuklanmoqda..."
                    : isLastQuestion
                    ? "Testni yakunlash"
                    : "Keyingi savol"}
                </span>
                {!isSubmitting && (isLastQuestion ? <Check /> : <ChevronRight />)}
              </Button>
            </div>
          </div>
        </div>
      </div>

      {skipConfirmVisible && (
        <div
          className={`fixed inset-0 z-20 flex justify-center px-4 pb-6 transition-opacity duration-150 items-center sm:pb-0 ${
            skipConfirmOpen ? "bg-black/40 opacity-100" : "bg-black/0 opacity-0"
          }`}
        >
          <div
            className={`w-full max-w-md rounded-2xl bg-white p-6 text-center shadow-xl flex flex-col items-center transition-all duration-150 sm:p-6 ${
              skipConfirmOpen ? "translate-y-0 opacity-100" : "translate-y-2 opacity-0"
            }`}
          >
            <Info />
            <h2 className="mt-1 text-[20px] leading-[120%] font-semibold text-[#131314]">
              Savolni o'tkazishga aminmisiz?
            </h2>
            <p className="text-base leading-5 text-[#747479]">
              Savolni o'tkazganingizdan so'ng uni orqaga qaytarish imkoni bo'lmaydi
            </p>
            <div className="mt-3 w-full flex h-11 items-center justify-between gap-1">
              <Button
                type="button"
                onClick={() => {
                  setSkipConfirmOpen(false);
                  setTimeout(() => setSkipConfirmVisible(false), 180);
                }}
                className="bg-white flex-1 h-full shadow-none font-semibold leading-[120%] text-[#747479] hover:bg-white cursor-pointer"
              >
                Bekor qilish
              </Button>
              <Button
                type="button"
                onClick={handleSkipConfirm}
                className="flex-1 h-full rounded-lg bg-[#E73C50] text-white hover:bg-[#F18A96] focus:bg-[#B93040] cursor-pointer"
              >
                O'tkazish
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Test;
