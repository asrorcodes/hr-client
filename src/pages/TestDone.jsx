import { useEffect, useMemo } from "react";
import { Navigate } from "react-router-dom";
import { BarChart3, Clock, HeartCrack, PieChart, ThumbsUp } from "lucide-react";
import testData from "../data/testQuestions.json";

const DONE_KEY = "test_done";
const RESULT_KEY = "test_result";
const ANSWERS_KEY = "test_answers";
const TELEGRAM_SENT_KEY = "telegram_result_sent";
const TELEGRAM_BOT_TOKEN =
  import.meta.env.VITE_TELEGRAM_BOT_TOKEN ?? "";
const TELEGRAM_CHAT_ID = import.meta.env.VITE_TELEGRAM_CHAT_ID ?? "";
const ANSWER_LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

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

const getPassingScore = (value, totalQuestions) => {
  const parsed = Number(value);
  if (Number.isFinite(parsed) && parsed > 0) {
    return Math.min(parsed, totalQuestions);
  }
  return totalQuestions;
};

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
        if (
          entry &&
          entry.questionId !== undefined &&
          entry.questionId !== null
        ) {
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

const buildResult = ({
  questions,
  answersMap,
  durationSeconds,
  passingScore,
  timeSpentSeconds,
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

  const normalizedPassingScore = getPassingScore(passingScore, totalQuestions);
  const skipped = Math.max(0, totalQuestions - correct - incorrect);
  const passed = correct >= normalizedPassingScore;
  const safeTimeSpent = Number.isFinite(timeSpentSeconds)
    ? timeSpentSeconds
    : durationSeconds;

  return {
    totalQuestions,
    correct,
    incorrect,
    skipped,
    passed,
    passingScore: normalizedPassingScore,
    timeSpentSeconds: safeTimeSpent,
  };
};

const readStoredResult = (questions, passingScore, durationSeconds) => {
  const raw = localStorage.getItem(RESULT_KEY);
  if (raw) {
    try {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object") {
        const totalQuestions = Number.isFinite(parsed.totalQuestions)
          ? parsed.totalQuestions
          : questions.length;
        const correct = Number.isFinite(parsed.correct) ? parsed.correct : 0;
        const incorrect = Number.isFinite(parsed.incorrect)
          ? parsed.incorrect
          : 0;
        const normalizedPassingScore = getPassingScore(
          Number.isFinite(parsed.passingScore)
            ? parsed.passingScore
            : passingScore,
          totalQuestions
        );
        const skipped = Number.isFinite(parsed.skipped)
          ? parsed.skipped
          : Math.max(0, totalQuestions - correct - incorrect);
        const passed =
          typeof parsed.passed === "boolean"
            ? parsed.passed
            : correct >= normalizedPassingScore;
        const timeSpentSeconds = Number.isFinite(parsed.timeSpentSeconds)
          ? parsed.timeSpentSeconds
          : durationSeconds;
        return {
          totalQuestions,
          correct,
          incorrect,
          skipped,
          passed,
          passingScore: normalizedPassingScore,
          timeSpentSeconds,
        };
      }
    } catch (error) {
      // Fall through to compute from stored answers.
    }
  }
  const answersMap = loadStoredAnswers();
  return buildResult({
    questions,
    answersMap,
    durationSeconds,
    passingScore,
  });
};

const buildTelegramMessage = ({ userName, userPhone, result }) => {
  const safeName = userName?.trim() || "Noma'lum";
  const safePhone = userPhone?.trim() || "Noma'lum";
  const status = result.passed ? "Testdan o'tdi" : "Testdan o'tolmadi";
  return [
    "Test natijasi",
    `Ism: ${safeName}`,
    `Telefon: ${safePhone}`,
    `Correct: ${result.correct}`,
    `Incorrect: ${result.incorrect}`,
    `Skipped: ${result.skipped}`,
    status,
  ].join("\n");
};

const sendTelegramMessage = async (message) => {
  if (!TELEGRAM_BOT_TOKEN || !TELEGRAM_CHAT_ID) {
    return false;
  }
  const response = await fetch(
    `https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        chat_id: TELEGRAM_CHAT_ID,
        text: message,
      }),
    }
  );
  return response.ok;
};

function TestDone() {
  const done = localStorage.getItem(DONE_KEY) === "true";
  const { questions = [], timeLimitSeconds } = testData;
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
  const result = useMemo(() => {
    const storedResult = readStoredResult(
      questions,
      passingScore,
      durationSeconds
    );
    if (storedResult) {
      return storedResult;
    }
    return buildResult({
      questions,
      answersMap: {},
      durationSeconds,
      passingScore,
      timeSpentSeconds: durationSeconds,
    });
  }, [durationSeconds, passingScore, questions]);

  useEffect(() => {
    if (!done) {
      return;
    }

    const userName = localStorage.getItem("user_name") || "";
    const userPhone = localStorage.getItem("user_phone") || "";
    const signature = [
      userName,
      userPhone,
      result.correct,
      result.incorrect,
      result.skipped,
      result.passed,
    ].join("|");
    const sentSignature = localStorage.getItem(TELEGRAM_SENT_KEY);
    if (sentSignature === signature) {
      return;
    }

    const message = buildTelegramMessage({
      userName,
      userPhone,
      result,
    });

    let cancelled = false;
    const send = async () => {
      try {
        const ok = await sendTelegramMessage(message);
        if (!cancelled && ok) {
          localStorage.setItem(TELEGRAM_SENT_KEY, signature);
        }
      } catch (error) {
        // Ignore network errors to avoid blocking the UI.
      }
    };

    send();

    return () => {
      cancelled = true;
    };
  }, [
    done,
    result.correct,
    result.incorrect,
    result.passed,
    result.skipped,
  ]);

  if (!done) {
    return <Navigate to="/hi" replace />;
  }

  const {
    correct,
    incorrect,
    skipped,
    totalQuestions,
    passed,
    timeSpentSeconds,
  } = result;
  const title = passed
    ? "Siz testni yakunladingiz!"
    : "Afsuski, siz o'ta olmadingiz (";
  const subtitle = passed
    ? "Tabriklaymiz, siz testni muvaffaqiyatli yakunladingiz."
    : "Afsuski, siz sinovdan o'tmadingiz. Sizga baxt va omad tilaymiz!";

  return (
    <div className="w-full  px-4 pb-24 pt-8 overflow-hidden">
      <div
        className="mx-auto flex h-full w-full max-w-2xl flex-col items-center text-center"
        style={{ maxWidth: "581px" }}
      >
        {passed ? (
          <svg
            width="56"
            height="56"
            viewBox="0 0 56 56"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d="M35.0003 13.72L32.667 23.3333H46.2703C46.9948 23.3333 47.7093 23.502 48.3573 23.826C49.0053 24.15 49.569 24.6204 50.0037 25.2C50.4383 25.7796 50.7321 26.4524 50.8617 27.1652C50.9913 27.878 50.9532 28.6112 50.7503 29.3067L45.3137 47.9733C45.0309 48.9427 44.4414 49.7942 43.6337 50.4C42.8259 51.0058 41.8434 51.3333 40.8337 51.3333H9.33366C8.09598 51.3333 6.909 50.8417 6.03383 49.9665C5.15866 49.0913 4.66699 47.9043 4.66699 46.6667V28C4.66699 26.7623 5.15866 25.5753 6.03383 24.7002C6.909 23.825 8.09598 23.3333 9.33366 23.3333H15.7737C16.6419 23.3329 17.4927 23.0902 18.2306 22.6327C18.9684 22.1751 19.564 21.5208 19.9503 20.7433L28.0003 4.66666C29.1007 4.68028 30.1837 4.94238 31.1685 5.43338C32.1534 5.92438 33.0145 6.63157 33.6876 7.50213C34.3607 8.37269 34.8284 9.3841 35.0557 10.4608C35.283 11.5375 35.2641 12.6516 35.0003 13.72Z"
              fill="#16C647"
              stroke="white"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
            <path d="M16.333 23.3333V51.3333V23.3333Z" fill="#16C647" />
            <path
              d="M16.333 23.3333V51.3333"
              stroke="white"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </svg>
        ) : (
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="56"
            height="56"
            viewBox="0 0 56 56"
            fill="none"
          >
            <rect width="56" height="56" fill="white" />
            <path
              d="M31.519 47.3969C31.0842 47.8963 30.5482 48.2974 29.9464 48.5737C29.3447 48.8499 28.6911 48.9949 28.029 48.9991C27.3669 49.0033 26.7115 48.8666 26.1063 48.598C25.5012 48.3294 24.9601 47.9351 24.519 47.4413L11.667 34.9999C8.16699 31.4999 4.66699 27.5333 4.66699 22.1666C4.66657 19.5699 5.4539 17.0341 6.92498 14.8943C8.39606 12.7544 10.4817 11.1112 12.9063 10.1816C15.331 9.25206 17.9806 9.07991 20.5051 9.68791C23.0297 10.2959 25.3104 11.6554 27.046 13.5869C27.3048 13.8287 27.6457 13.9634 27.9999 13.9638C28.354 13.9642 28.6952 13.8304 28.9547 13.5893C30.6901 11.6579 32.9706 10.2984 35.495 9.69038C38.0193 9.08231 40.6687 9.25427 43.0932 10.1835C45.5178 11.1128 47.6034 12.7557 49.0747 14.8952C50.5459 17.0346 51.3336 19.5701 51.3337 22.1666C51.3337 27.5099 47.8337 31.4999 44.3337 34.9999L31.519 47.3969Z"
              fill="#E73C50"
              stroke="white"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
            <path
              d="M28.9543 13.5894C27.3163 15.4374 26.271 17.08 25.6526 18.6434L30.6763 23.674C30.895 23.8928 31.0179 24.1895 31.0179 24.4989C31.0179 24.8082 30.895 25.1049 30.6763 25.3237L25.326 30.674C25.1072 30.8928 24.9844 31.1895 24.9844 31.4989C24.9844 31.8082 25.1072 32.1049 25.326 32.3237L28 35"
              stroke="white"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </svg>
        )}
        <h1 className="mt-3 text-[20px] sm:text-[24px] font-semibold leading-[120%] text-[#131314]">
          {title}
        </h1>
        <p className="mt-2 leading-5 text-[#747479]">{subtitle}</p>
        <div className="mt-6 w-full flex sm:flex-row flex-col items-center gap-3">
          <div className="rounded-[16px] flex-1 w-full sm:w-auto border border-[#ECECEE] bg-white p-4 text-left">
            <div className="flex items-center gap-1 text-sm text-[#747479]">
              <BarChart3 className="h-5 w-5" />
              <span className="font-medium text-[15px] leading-4.5">
                Natija
              </span>
            </div>
            <div className="mt-3 sm:mt-8 text-[28px] font-semibold leading-[120%] text-[#131314]">
              {correct}/{totalQuestions}
            </div>
          </div>

          <div className="rounded-[16px] flex-1 w-full sm:w-auto border border-[#ECECEE] bg-white p-4 text-left">
            <div className="flex items-center gap-2 text-sm text-[#747479]">
              <Clock className="h-5 w-5" />
              <span className="font-medium text-[15px] leading-4.5">Vaqt</span>
            </div>
            <div className="mt-3 sm:mt-8 text-[28px] font-semibold leading-[120%] text-[#131314]">
              {formatTime(timeSpentSeconds)}
            </div>
          </div>
        </div>
        <div className="mt-3 w-full rounded-[16px] border border-[#ECECEE] p-6 text-left">
          <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
            <div className="flex items-center gap-2 text-[#747479]">
              <PieChart className="h-4 w-4" />
              <span className="font-medium leading-4.5 text-[15px]">
                Statistika
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-[6px] bg-[#E8F9ED] px-2 py-1 text-[#16C647]">
                To'g'ri {correct}
              </span>
              <span className="rounded-[6px] bg-[#FDECEE] px-2 py-1 text-[#E73C50]">
                Noto'g'ri {incorrect}
              </span>
              <span className="rounded-[6px] bg-[#F1F1F4] px-2 py-1 text-[#131314]">
                O'tkazilgan {skipped}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default TestDone;
