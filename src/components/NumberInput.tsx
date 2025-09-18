import React, { useState, useEffect, useRef } from "react";
import styles from "../styles/number-input.module.css";
import { isMobile } from "react-device-detect";

interface NumberInputProps {
  expectedLength: number;
  onSubmit: (input: number[]) => void;
  onInputChange?: (input: number[]) => void;
  isVisible: boolean;
  disabled?: boolean;
  placeholder?: string;
  showValidation?: boolean;
  autoFocus?: boolean;
  size?: "small" | "medium" | "large";
}

export const NumberInput: React.FC<NumberInputProps> = ({
  expectedLength,
  onSubmit,
  onInputChange,
  isVisible,
  disabled = false,
  placeholder = "Enter the numbers you remember...",
  showValidation = true,
  autoFocus = true,
  size = "medium",
}) => {
  const [inputValue, setInputValue] = useState("");
  const [parsedNumbers, setParsedNumbers] = useState<number[]>([]);
  const [validationState, setValidationState] = useState<
    "neutral" | "valid" | "invalid"
  >("neutral");
  const [showFeedback, setShowFeedback] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isVisible && autoFocus && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isVisible, autoFocus]);

  useEffect(() => {
    // Parse input and validate
    const cleanInput = inputValue.replace(/[^0-9]/g, "");
    const numbers = cleanInput.split("").map((char) => parseInt(char, 10));

    setParsedNumbers(numbers);

    if (onInputChange) {
      onInputChange(numbers);
    }

    // Validation logic
    if (showValidation && cleanInput.length > 0) {
      if (numbers.length === expectedLength) {
        setValidationState("valid");
      } else if (numbers.length > expectedLength) {
        setValidationState("invalid");
      } else {
        setValidationState("neutral");
      }
    } else {
      setValidationState("neutral");
    }
  }, [inputValue, expectedLength, onInputChange, showValidation]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    // Only allow digits and limit to reasonable length
    if (value.length <= expectedLength + 5) {
      setInputValue(value);
    }
  };

  const handleNumberClick = (number: number) => {
    if (!disabled) {
      setInputValue((prev) => prev + number.toString());
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (parsedNumbers.length > 0 && !disabled) {
      setShowFeedback(true);
      onSubmit(parsedNumbers);

      // Reset feedback after animation
      setTimeout(() => {
        setShowFeedback(false);
      }, 1000);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && parsedNumbers.length > 0 && !disabled) {
      handleSubmit(e as any);
    }
  };

  const clearInput = () => {
    setInputValue("");
    setParsedNumbers([]);
    setValidationState("neutral");
    if (inputRef.current) {
      inputRef.current.focus();
    }
  };

  if (!isVisible) {
    return null;
  }

  const containerClasses = [
    styles.numberInput,
    styles[`input${size.charAt(0).toUpperCase() + size.slice(1)}`],
    showFeedback ? styles.inputSubmitting : "",
  ]
    .filter(Boolean)
    .join(" ");

  const inputClasses = [
    styles.inputField,
    styles[validationState],
    disabled ? styles.inputDisabled : "",
  ]
    .filter(Boolean)
    .join(" ");

  const listNumbers = Array.from({ length: 10 }, (_, i) => i);

  return (
    <div
      className={containerClasses}
      role="region"
      aria-label="Number input section"
    >
      <div className={styles.inputHeader}>
        <h3 className={styles.inputTitle}>Enter the numbers in order:</h3>
        <div className={styles.inputHint}>
          Expected: {expectedLength} digits | Entered: {parsedNumbers.length}
        </div>
      </div>

      {isMobile && (
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: "10px",
            marginBlock: "10px",
          }}
        >
          {listNumbers.map((number, index) => (
            <div
              key={index}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "10px",
                width: "40px",
                height: "40px",
                color: "white",
                backgroundColor: "#646cff",
                fontSize: "2rem",
                fontWeight: "bold",
                borderRadius: "8px",
                boxShadow: "0 2px 8px rgba(0, 0, 0, 0.1)",
                animationDelay: `${index * 0.1}s`,
                cursor: disabled ? "not-allowed" : "pointer",
              }}
              onClick={() => handleNumberClick(number)}
            >
              {number}
            </div>
          ))}
        </div>
      )}

      <form onSubmit={handleSubmit} className={styles.inputForm}>
        <div className={styles.inputContainer}>
          <input
            ref={inputRef}
            type="text"
            value={inputValue}
            onChange={handleInputChange}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            disabled={disabled}
            className={inputClasses}
            aria-label="Number sequence input"
            aria-describedby="input-validation"
            autoComplete="off"
            spellCheck={false}
          />

          {inputValue && (
            <button
              type="button"
              onClick={clearInput}
              className={styles.clearButton}
              aria-label="Clear input"
              disabled={disabled}
            >
              ×
            </button>
          )}
        </div>

        <div className={styles.inputActions}>
          <button
            type="submit"
            disabled={disabled || parsedNumbers.length === 0}
            className={styles.submitButton}
          >
            Submit Answer
          </button>
        </div>
      </form>

      {showValidation && (
        <div id="input-validation" className={styles.validationContainer}>
          {validationState === "valid" && (
            <div
              className={
                styles.validationMessage + " " + styles.validationValid
              }
            >
              ✓ Correct length! Ready to submit.
            </div>
          )}
          {validationState === "invalid" && (
            <div
              className={
                styles.validationMessage + " " + styles.validationInvalid
              }
            >
              ⚠ Too many digits. Expected {expectedLength}.
            </div>
          )}
          {validationState === "neutral" && parsedNumbers.length > 0 && (
            <div
              className={
                styles.validationMessage + " " + styles.validationNeutral
              }
            >
              Keep typing... ({parsedNumbers.length}/{expectedLength})
            </div>
          )}
        </div>
      )}

      {parsedNumbers.length > 0 && (
        <div className={styles.previewContainer}>
          <div className={styles.previewLabel}>Your input:</div>
          <div className={styles.previewNumbers}>
            {parsedNumbers.map((number, index) => (
              <span key={index} className={styles.previewNumber}>
                {number}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default NumberInput;
