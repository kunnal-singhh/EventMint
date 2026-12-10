const EMAIL_REGEX = /^\S+@\S+\.\S+$/;
const PHONE_REGEX = /^[+\d\s()-]{7,20}$/;

const isEmptyValue = (val) => {
  if (val === undefined || val === null) return true;
  if (Array.isArray(val)) return val.length === 0;
  return String(val).trim() === "";
};

export const validateAndNormalizeResponses = (formFields = [], submittedValues = {}) => {
  const errors = {};
  const normalizedResponses = [];

  for (const field of formFields) {
    const rawValue = submittedValues[field.fieldId];
    const empty = isEmptyValue(rawValue);

    if (field.required && empty) {
      errors[field.fieldId] = `${field.label} is required`;
      continue;
    }

    if (empty) {
      normalizedResponses.push({
        fieldId: field.fieldId,
        label: field.label,
        type: field.type,
        value: field.type === "checkbox" ? [] : "",
      });
      continue;
    }

    if (field.type === "email") {
      const str = String(rawValue).trim();
      if (!EMAIL_REGEX.test(str)) {
        errors[field.fieldId] = `${field.label} must be a valid email address`;
        continue;
      }
      normalizedResponses.push({ fieldId: field.fieldId, label: field.label, type: field.type, value: str });
      continue;
    }

    if (field.type === "phone") {
      const str = String(rawValue).trim();
      if (!PHONE_REGEX.test(str)) {
        errors[field.fieldId] = `${field.label} must be a valid phone number`;
        continue;
      }
      normalizedResponses.push({ fieldId: field.fieldId, label: field.label, type: field.type, value: str });
      continue;
    }

    if (field.type === "number") {
      const num = Number(rawValue);
      if (Number.isNaN(num)) {
        errors[field.fieldId] = `${field.label} must be a valid number`;
        continue;
      }
      normalizedResponses.push({ fieldId: field.fieldId, label: field.label, type: field.type, value: num });
      continue;
    }

    if (field.type === "dropdown" || field.type === "radio") {
      const str = String(rawValue).trim();
      if (field.options?.length && !field.options.includes(str)) {
        errors[field.fieldId] = `Invalid option selected for ${field.label}`;
        continue;
      }
      normalizedResponses.push({ fieldId: field.fieldId, label: field.label, type: field.type, value: str });
      continue;
    }

    if (field.type === "checkbox") {
      const arr = Array.isArray(rawValue)
        ? rawValue.map((v) => String(v).trim()).filter(Boolean)
        : [String(rawValue).trim()].filter(Boolean);
      const invalid = field.options?.length ? arr.some((v) => !field.options.includes(v)) : false;
      if (invalid) {
        errors[field.fieldId] = `Invalid option selected for ${field.label}`;
        continue;
      }
      normalizedResponses.push({ fieldId: field.fieldId, label: field.label, type: field.type, value: arr });
      continue;
    }

    normalizedResponses.push({
      fieldId: field.fieldId,
      label: field.label,
      type: field.type,
      value: String(rawValue).trim(),
    });
  }

  const nameField =
    normalizedResponses.find((r) => /name/i.test(r.fieldId) || /name/i.test(r.label)) ||
    normalizedResponses.find((r) => r.type === "short_text" && !isEmptyValue(r.value));
  const emailField = normalizedResponses.find(
    (r) => r.type === "email" || /email/i.test(r.fieldId)
  );
  const phoneField = normalizedResponses.find(
    (r) => r.type === "phone" || /phone|mobile/i.test(r.fieldId)
  );

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    responses: normalizedResponses,
    participantName: String(nameField?.value || "Participant").trim(),
    participantEmail: String(emailField?.value || "").trim().toLowerCase(),
    participantPhone: String(phoneField?.value || "").trim(),
  };
};
