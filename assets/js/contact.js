/**
 * Contact form: client-side validation and a prepared mailto hand-off.
 * This assessment build has no backend; the success state says so plainly
 * instead of pretending a request was sent.
 */
const VALIDATORS = {
  name: (value) => value.trim().length >= 2,
  email: (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim()),
  org: (value) => value.trim().length >= 2,
  role: (value) => value !== "",
  consent: (_value, input) => input.checked,
};

export function initContactForm() {
  const form = document.getElementById("demo-form");
  const success = document.getElementById("form-success");
  if (!form || !success) return;

  const fields = [...form.querySelectorAll("[data-field]")];
  const mailtoLink = success.querySelector("[data-mailto]");
  const successName = success.querySelector("[data-success-name]");
  const resetButton = success.querySelector("[data-reset-form]");

  // Partner cards pre-fill the form with the right conversation.
  document.querySelectorAll("[data-interest]").forEach((trigger) => {
    trigger.addEventListener("click", () => {
      const role = form.querySelector("#role");
      const message = form.querySelector("#message");
      if (role && trigger.dataset.interest) role.value = trigger.dataset.interest;
      if (message && trigger.dataset.interestMessage && !message.value.trim()) {
        message.value = trigger.dataset.interestMessage;
      }
    });
  });

  const inputOf = (field) => field.querySelector("input, select, textarea");

  const setError = (field, hasError) => {
    field.classList.toggle("field--error", hasError);
    const input = inputOf(field);
    if (input) input.setAttribute("aria-invalid", String(hasError));
  };

  const validateField = (field) => {
    const key = field.dataset.field;
    const input = inputOf(field);
    if (!input || !VALIDATORS[key]) return true;
    const valid = VALIDATORS[key](input.value, input);
    setError(field, !valid);
    return valid;
  };

  fields.forEach((field) => {
    const input = inputOf(field);
    if (!input) return;
    input.addEventListener("blur", () => {
      field.dataset.touched = "true";
      validateField(field);
    });
    input.addEventListener("input", () => {
      if (field.classList.contains("field--error")) validateField(field);
    });
    input.addEventListener("change", () => {
      if (field.classList.contains("field--error") || input.type === "checkbox") validateField(field);
    });
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    let firstInvalid = null;

    fields.forEach((field) => {
      field.dataset.touched = "true";
      const valid = validateField(field);
      if (!valid && !firstInvalid) firstInvalid = field;
    });

    if (firstInvalid) {
      inputOf(firstInvalid)?.focus();
      return;
    }

    const data = new FormData(form);
    const get = (key) => (data.get(key) || "").toString().trim();
    const name = get("name");
    const email = get("email");
    const org = get("org");
    const role = get("role");
    const message = get("message");

    const subject = `Clinical demonstration request — ${org}`;
    const body = [
      `Name: ${name}`,
      `Work email: ${email}`,
      `Organisation: ${org}`,
      `Role: ${role}`,
      message ? `Message: ${message}` : "",
      "",
      "Sent from the Skitii website concept.",
    ]
      .filter(Boolean)
      .join("\n");

    if (mailtoLink) {
      mailtoLink.href = `mailto:hello@skitii.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    }
    if (successName) successName.textContent = name.split(" ")[0] || name;

    form.hidden = true;
    success.hidden = false;
    success.focus();
  });

  resetButton?.addEventListener("click", () => {
    form.reset();
    fields.forEach((field) => {
      field.classList.remove("field--error");
      delete field.dataset.touched;
      const input = inputOf(field);
      if (input) input.setAttribute("aria-invalid", "false");
    });
    success.hidden = true;
    form.hidden = false;
    form.querySelector("input")?.focus();
  });
}

export function initPrintButtons() {
  document.querySelectorAll("[data-print]").forEach((button) => {
    button.addEventListener("click", () => window.print());
  });
}
