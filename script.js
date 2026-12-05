(function () {
  const LAUNCH_DATE_UTC = Date.UTC(2027, 2, 15, 0, 0, 0); // 15 Mar 2027 00:00 UTC
  const STORAGE_KEY = "anar_security_briefing_email";

  const daysEl = document.getElementById("cd-days");
  const hoursEl = document.getElementById("cd-hours");
  const minutesEl = document.getElementById("cd-minutes");
  const secondsEl = document.getElementById("cd-seconds");
  const yearEl = document.getElementById("year");

  const form = document.getElementById("notify-form");
  const emailInput = document.getElementById("email-input");
  const feedbackEl = document.getElementById("form-feedback");

  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear());
  }

  function pad(value) {
    return String(value).padStart(2, "0");
  }

  function updateCountdown() {
    const now = Date.now();
    const diff = Math.max(0, LAUNCH_DATE_UTC - now);

    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
    const minutes = Math.floor((diff / (1000 * 60)) % 60);
    const seconds = Math.floor((diff / 1000) % 60);

    if (daysEl) daysEl.textContent = pad(days);
    if (hoursEl) hoursEl.textContent = pad(hours);
    if (minutesEl) minutesEl.textContent = pad(minutes);
    if (secondsEl) secondsEl.textContent = pad(seconds);
  }

  updateCountdown();
  setInterval(updateCountdown, 1000);

  function setFeedback(message, isError) {
    if (!feedbackEl) return;
    feedbackEl.textContent = message;
    feedbackEl.classList.toggle("is-error", Boolean(isError));
  }

  function isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
  }

  try {
    const savedEmail = localStorage.getItem(STORAGE_KEY);
    if (savedEmail && emailInput) {
      emailInput.value = savedEmail;
      setFeedback(
        "Briefing request registered for " + savedEmail + ". Our team will reach out prior to launch.",
        false
      );
    }
  } catch (_) {
    // Ignore storage access errors in restricted contexts
  }

  if (form && emailInput) {
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      const email = emailInput.value.trim();

      if (!isValidEmail(email)) {
        setFeedback("Please enter a valid corporate email address.", true);
        emailInput.focus();
        return;
      }

      try {
        localStorage.setItem(STORAGE_KEY, email);
      } catch (_) {
        // Ignore storage access errors
      }

      setFeedback(
        "Briefing request logged for " + email + ". Priority launch updates will be dispatched.",
        false
      );
    });
  }
})();
