import { useMemo, useRef, useState } from "react";

function CodeInput({ length = 4, codeError = false, onChange }) {
  const [values, setValues] = useState(() => Array.from({ length }, () => ""));
  const inputRefs = useRef([]);

  const isError = Boolean(codeError);
  const inputClassName = useMemo(() => {
    return [
      "h-12 w-12 rounded-[8px] border text-center text-lg font-semibold",
      "text-[#1d1d1e] placeholder:text-[#a0a0a5] focus:outline-none",
      isError ? "border-[#E73C50]" : "border-gray-300",
    ].join(" ");
  }, [isError]);

  const updateValues = (nextValues) => {
    setValues(nextValues);
    if (onChange) {
      onChange(nextValues.join(""));
    }
  };

  const handleChange = (index, event) => {
    const raw = event.target.value;
    const nextChar = raw.replace(/\D/g, "").slice(-1);
    const nextValues = [...values];
    nextValues[index] = nextChar;
    updateValues(nextValues);

    if (nextChar && index < length - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index, event) => {
    if (event.key !== "Backspace") {
      return;
    }
    if (values[index]) {
      return;
    }
    if (index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handlePaste = (event) => {
    const pasted = event.clipboardData.getData("text").replace(/\D/g, "");
    if (!pasted) {
      return;
    }
    const nextValues = Array.from({ length }, (_, idx) => pasted[idx] || "");
    updateValues(nextValues);

    const lastFilled = Math.min(pasted.length, length) - 1;
    if (lastFilled >= 0) {
      inputRefs.current[lastFilled]?.focus();
    }
  };

  return (
    <div>
      <div className="flex gap-3" onPaste={handlePaste}>
        {values.map((value, index) => (
          <input
            key={`code-input-${index}`}
            ref={(el) => {
              inputRefs.current[index] = el;
            }}
            value={value}
            onChange={(event) => handleChange(index, event)}
            onKeyDown={(event) => handleKeyDown(index, event)}
            className={inputClassName}
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={1}
            aria-label={`Code digit ${index + 1}`}
          />
        ))}
      </div>
      {isError && (
        <p className="mt-2 text-sm text-[#E73C50]">{codeError}</p>
      )}
    </div>
  );
}

export default CodeInput;
