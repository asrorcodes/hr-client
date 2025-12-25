import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Check, Clock, ChevronRight, Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import testData from "../data/testQuestions.json";

const END_TIME_KEY = "test_end_time";
const PROGRESS_KEY = "test_current_index";
const ANSWERS_KEY = "test_answers";
const DONE_KEY = "test_done";
const RESULT_KEY = "test_result";
const QUESTION_ORDER_KEY = "test_question_order";
const ANSWER_LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

const getCorrectIndex = (question) => {
  if (!question) {
    return null;
  }
  const { answer, options = [] } = question;
  if (Number.isInteger(answer)) {
    return answer;
  }
  if (typeof answer === "string") {
    const trimmed = answer.trim();
    const letterIndex = ANSWER_LETTERS.indexOf(trimmed.toUpperCase());
    if (letterIndex >= 0) {
      return letterIndex;
    }
    const optionIndex = options.findIndex((option) => option === trimmed);
    if (optionIndex >= 0) {
      return optionIndex;
    }
  }
  return null;
};

const loadStoredAnswers = () => {
  const raw = localStorage.getItem(ANSWERS_KEY);
  if (!raw) {
    return {};
  }
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.reduce((acc, entry) => {
        if (entry && entry.questionId !== undefined && entry.questionId !== null) {
          acc[entry.questionId] = entry;
        }
        return acc;
      }, {});
    }
    if (parsed && typeof parsed === "object") {
      return parsed;
    }
  } catch (error) {
    return {};
  }
  return {};
};

const getPassingScore = (value, totalQuestions) => {
  const parsed = Number(value);
  if (Number.isFinite(parsed) && parsed > 0) {
    return Math.min(parsed, totalQuestions);
  }
  return totalQuestions;
};

const buildResult = ({
  questions,
  answersMap,
  durationSeconds,
  remainingSeconds,
  passingScore,
}) => {
  const totalQuestions = questions.length;
  let correct = 0;
  let incorrect = 0;

  questions.forEach((question) => {
    const entry =
      answersMap?.[question.id] ?? answersMap?.[String(question.id)];
    if (!entry || entry.skipped) {
      return;
    }
    const isCorrect =
      typeof entry.isCorrect === "boolean"
        ? entry.isCorrect
        : entry.selectedIndex === getCorrectIndex(question);
    if (isCorrect) {
      correct += 1;
    } else {
      incorrect += 1;
    }
  });

  const skipped = Math.max(0, totalQuestions - correct - incorrect);
  const safeRemaining = Number.isFinite(remainingSeconds)
    ? Math.max(0, remainingSeconds)
    : 0;
  const timeSpentSeconds = Math.max(
    0,
    durationSeconds - Math.min(durationSeconds, safeRemaining)
  );
  const normalizedPassingScore = getPassingScore(passingScore, totalQuestions);
  const passed = correct >= normalizedPassingScore;

  return {
    totalQuestions,
    correct,
    incorrect,
    skipped,
    passed,
    passingScore: normalizedPassingScore,
    durationSeconds,
    timeSpentSeconds,
  };
};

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

const shuffleQuestions = (items) => {
  const next = [...items];
  for (let i = next.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [next[i], next[j]] = [next[j], next[i]];
  }
  return next;
};

const getStoredQuestionOrder = (questions) => {
  if (!Array.isArray(questions) || questions.length === 0) {
    return [];
  }

  const questionMap = new Map(
    questions.map((question) => [String(question.id), question])
  );
  const raw = localStorage.getItem(QUESTION_ORDER_KEY);
  if (raw) {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length === questions.length) {
        const ordered = [];
        const seen = new Set();
        for (const id of parsed) {
          const key = String(id);
          if (seen.has(key)) {
            ordered.length = 0;
            break;
          }
          const question = questionMap.get(key);
          if (!question) {
            ordered.length = 0;
            break;
          }
          ordered.push(question);
          seen.add(key);
        }
        if (ordered.length === questions.length) {
          return ordered;
        }
      }
    } catch (error) {
      // Fall through to new shuffle.
    }
  }

  const shuffled = shuffleQuestions(questions);
  const ids = shuffled.map((question) => question.id);
  localStorage.setItem(QUESTION_ORDER_KEY, JSON.stringify(ids));
  return shuffled;
};

function Test() {
  const navigate = useNavigate();
  const { questions: rawQuestions = [], timeLimitSeconds } = testData;
  const questions = useMemo(
    () => getStoredQuestionOrder(rawQuestions),
    [rawQuestions]
  );
  const durationSeconds = useMemo(() => {
    const parsed = Number(timeLimitSeconds);
    if (Number.isFinite(parsed) && parsed > 0) {
      return parsed;
    }
    return questions.length * 60;
  }, [questions.length, timeLimitSeconds]);
  const passingScore = useMemo(
    () => getPassingScore(testData.passingScore, questions.length),
    [questions.length, testData.passingScore]
  );
  const endTimeRef = useRef(null);
  const answersRef = useRef(loadStoredAnswers());
  const doneRef = useRef(false);
  const [remainingSeconds, setRemainingSeconds] = useState(() => {
    const now = Date.now();
    const storedEnd = Number(localStorage.getItem(END_TIME_KEY));
    const durationMs = durationSeconds * 1000;
    let endTime = storedEnd;
    if (!Number.isFinite(endTime) || endTime <= 0) {
      endTime = now + durationMs;
      localStorage.setItem(END_TIME_KEY, String(endTime));
    }
    endTimeRef.current = endTime;
    return Math.max(0, Math.ceil((endTime - now) / 1000));
  });
  const [currentIndex, setCurrentIndex] = useState(() => {
    const storedIndex = Number(localStorage.getItem(PROGRESS_KEY));
    if (!Number.isFinite(storedIndex) || storedIndex < 0) {
      return 0;
    }
    if (questions.length === 0) {
      return 0;
    }
    return Math.min(storedIndex, questions.length - 1);
  });
  const [selectedIndex, setSelectedIndex] = useState(null);
  const [skipConfirmVisible, setSkipConfirmVisible] = useState(false);
  const [skipConfirmOpen, setSkipConfirmOpen] = useState(false);
  const question = questions[currentIndex];
  const isLastQuestion =
    questions.length > 0 && currentIndex === questions.length - 1;

  const recordAnswer = useCallback((currentQuestion, answerIndex, skipped) => {
    if (!currentQuestion) {
      return;
    }
    const correctIndex = getCorrectIndex(currentQuestion);
    const isCorrect =
      !skipped &&
      correctIndex !== null &&
      answerIndex !== null &&
      answerIndex === correctIndex;
    const nextAnswers = {
      ...answersRef.current,
      [currentQuestion.id]: {
        questionId: currentQuestion.id,
        answer: skipped
          ? "skipped"
          : currentQuestion.options?.[answerIndex],
        selectedIndex: skipped ? null : answerIndex,
        skipped: Boolean(skipped),
        isCorrect,
      },
    };
    answersRef.current = nextAnswers;
    localStorage.setItem(ANSWERS_KEY, JSON.stringify(nextAnswers));
  }, []);

  const finishTest = useCallback(
    (finalRemainingSeconds) => {
      if (doneRef.current) {
        return;
      }
      if (localStorage.getItem(DONE_KEY) === "true") {
        doneRef.current = true;
        navigate("/done", { replace: true });
        return;
      }
      const answersMap = answersRef.current || {};
      const result = buildResult({
        questions,
        answersMap,
        durationSeconds,
        remainingSeconds: finalRemainingSeconds,
        passingScore,
      });
      localStorage.setItem(DONE_KEY, "true");
      localStorage.setItem(RESULT_KEY, JSON.stringify(result));
      doneRef.current = true;
      navigate("/done", { replace: true });
    },
    [durationSeconds, navigate, passingScore, questions]
  );

  useEffect(() => {
    if (localStorage.getItem(DONE_KEY) === "true") {
      doneRef.current = true;
      navigate("/done", { replace: true });
    }
  }, [navigate]);

  useEffect(() => {
    localStorage.setItem(PROGRESS_KEY, String(currentIndex));
  }, [currentIndex]);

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
        finishTest(0);
      }
    };

    timerId = setInterval(tick, 1000);
    tick();
    return () => {
      if (timerId) {
        clearInterval(timerId);
      }
    };
  }, [finishTest]);

  const handleSkip = () => {
    if (question) {
      const payload = {
        questionId: question.id,
        question: question.question,
        answer: "skipped",
        answerIndex: null,
      };
      console.log(JSON.stringify(payload));
      recordAnswer(question, null, true);
    }
    if (currentIndex >= questions.length - 1) {
      finishTest(remainingSeconds);
      return;
    }
    setSelectedIndex(null);
    setCurrentIndex((prev) => prev + 1);
  };

  const handleSkipRequest = () => {
    if (selectedIndex !== null || !question) {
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
    if (selectedIndex === null || !question) {
      return;
    }
    const answer = question.options?.[selectedIndex];
    const payload = {
      questionId: question.id,
      question: question.question,
      answer,
      answerIndex: selectedIndex,
    };
    console.log(JSON.stringify(payload));
    recordAnswer(question, selectedIndex, false);
    if (currentIndex >= questions.length - 1) {
      finishTest(remainingSeconds);
      return;
    }
    setSelectedIndex(null);
    setCurrentIndex((prev) => prev + 1);
  };

  const handleAnswerSelect = (index) => {
    if (!question) {
      return;
    }
    setSelectedIndex(index);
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
                <span>
                  {isLastQuestion ? "Testni yakunlash" : "Keyingi savol"}
                </span>
                {isLastQuestion ? <Check /> : <ChevronRight />}
              </Button>
            </div>
          </div>
        </div>
      </div>

      {skipConfirmVisible ? (
        <div
          className={`fixed inset-0 z-20 flex justify-center px-4 pb-6 transition-opacity duration-150 items-center sm:pb-0 ${
            skipConfirmOpen ? "bg-black/40 opacity-100" : "bg-black/0 opacity-0"
          }`}
        >
          <div
            className={`w-full max-w-md rounded-2xl bg-white p-6 text-center shadow-xl flex flex-col items-center transition-all duration-150 sm:p-6 ${
              skipConfirmOpen
                ? "translate-y-0 opacity-100"
                : "translate-y-2 opacity-0"
            }`}
          >
            <Info />
            <h2 className="mt-1 text-[20px] leading-[120%] font-semibold text-[#131314]">
              Savolni o'tkazishga aminmisiz?
            </h2>
            <p className="text-base leading-5 text-[#747479]">
              Savolni o'tkazganingizdan so'ng uni orqaga qaytarish imkoni
              bo'lmaydi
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
                className="flex-1 h-full rounded-lg bg-[#E73C50] text-white hover:bg-[#F18A96] focus:bg-[#B93040  ] cursor-pointer"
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
