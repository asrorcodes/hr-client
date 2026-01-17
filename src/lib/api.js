// API Configuration
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://13.63.2.212:9090";

/**
 * Register client with phone number and full name
 * @param {string} phoneNumber - Phone number in format 998XXXXXXXXX (without +)
 * @param {string} fullName - Full name of the user
 * @returns {Promise<{success: boolean, data?: any, error?: string}>}
 */
export async function registerClient(phoneNumber, fullName) {
  try {
    const response = await fetch(`${API_BASE_URL}/api/auth/client`, {
      method: "POST",
      headers: {
        accept: "*/*",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        phoneNumber,
        fullName,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      let errorMessage = "Xatolik yuz berdi";

      try {
        const errorData = JSON.parse(errorText);
        errorMessage = errorData.message || errorData.error || errorMessage;
      } catch {
        errorMessage =
          response.status === 400
            ? "Noto'g'ri ma'lumot"
            : `Server xatosi: ${response.status}`;
      }

      return {
        success: false,
        error: errorMessage,
      };
    }

    const data = await response.json();
    return {
      success: true,
      data,
    };
  } catch (error) {
    console.error("Registration error:", error);
    return {
      success: false,
      error: error.message || "Internet aloqasi bilan bog'lanishda xatolik",
    };
  }
}

/**
 * Get user forms list
 * @returns {Promise<{success: boolean, data?: any[], error?: string}>}
 */
export async function getForms() {
  try {
    const response = await fetch(`${API_BASE_URL}/api/user-form/get-forms`, {
      method: "GET",
      headers: {
        accept: "*/*",
      },
    });

    if (!response.ok) {
      const errorText = await response.text();
      let errorMessage = "Xatolik yuz berdi";

      try {
        const errorData = JSON.parse(errorText);
        errorMessage = errorData.message || errorData.error || errorMessage;
      } catch {
        errorMessage = `Server xatosi: ${response.status}`;
      }

      return {
        success: false,
        error: errorMessage,
      };
    }

    const data = await response.json();
    return {
      success: true,
      data,
    };
  } catch (error) {
    console.error("Get forms error:", error);
    return {
      success: false,
      error: error.message || "Internet aloqasi bilan bog'lanishda xatolik",
    };
  }
}

/**
 * Start user form with userId and formId
 * @param {string} userId - User ID from localStorage
 * @param {string} formId - Form ID from localStorage
 * @returns {Promise<{success: boolean, data?: any, error?: string}>}
 */
export async function startUserForm(userId, formId) {
  try {
    const response = await fetch(`${API_BASE_URL}/api/user-form`, {
      method: "POST",
      headers: {
        accept: "*/*",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        userId,
        formId,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      let errorMessage = "Xatolik yuz berdi";

      try {
        const errorData = JSON.parse(errorText);
        errorMessage = errorData.message || errorData.error || errorMessage;
      } catch {
        errorMessage =
          response.status === 400
            ? "Noto'g'ri ma'lumot"
            : `Server xatosi: ${response.status}`;
      }

      return {
        success: false,
        error: errorMessage,
      };
    }

    const data = await response.json();
    return {
      success: true,
      data,
    };
  } catch (error) {
    console.error("Start user form error:", error);
    return {
      success: false,
      error: error.message || "Internet aloqasi bilan bog'lanishda xatolik",
    };
  }
}

/**
 * Submit answer for a test question
 * @param {string} testId - Test ID
 * @param {string} userFormId - User Form ID from localStorage
 * @param {string} userAnswer - Selected variant text
 * @param {number} currentQuestionIndex - Current question index (always 1)
 * @returns {Promise<{success: boolean, data?: any, error?: string}>}
 */
export async function submitAnswer(testId, userFormId, userAnswer, currentQuestionIndex = 1) {
  try {
    const response = await fetch(`${API_BASE_URL}/api/user-form/answers`, {
      method: "POST",
      headers: {
        accept: "*/*",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        testId,
        userFormId,
        userAnswer,
        currentQuestionIndex,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      let errorMessage = "Xatolik yuz berdi";

      try {
        const errorData = JSON.parse(errorText);
        errorMessage = errorData.message || errorData.error || errorMessage;
      } catch {
        errorMessage =
          response.status === 400
            ? "Noto'g'ri ma'lumot"
            : `Server xatosi: ${response.status}`;
      }

      return {
        success: false,
        error: errorMessage,
      };
    }

    const data = await response.json();
    return {
      success: true,
      data,
    };
  } catch (error) {
    console.error("Submit answer error:", error);
    return {
      success: false,
      error: error.message || "Internet aloqasi bilan bog'lanishda xatolik",
    };
  }
}

/**
 * Finish test and get results
 * @param {string} userFormId - User Form ID from localStorage
 * @returns {Promise<{success: boolean, data?: any, error?: string}>}
 */
export async function finishTest(userFormId) {
  try {
    const response = await fetch(`${API_BASE_URL}/api/user-form/finishTest/${userFormId}`, {
      method: "PUT",
      headers: {
        accept: "*/*",
      },
    });

    if (!response.ok) {
      const errorText = await response.text();
      let errorMessage = "Xatolik yuz berdi";

      try {
        const errorData = JSON.parse(errorText);
        errorMessage = errorData.message || errorData.error || errorMessage;
      } catch {
        errorMessage = `Server xatosi: ${response.status}`;
      }

      return {
        success: false,
        error: errorMessage,
      };
    }

    const data = await response.json();
    return {
      success: true,
      data,
    };
  } catch (error) {
    console.error("Finish test error:", error);
    return {
      success: false,
      error: error.message || "Internet aloqasi bilan bog'lanishda xatolik",
    };
  }
}
