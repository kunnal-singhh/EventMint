const escapeCsvCell = (value) => {
  if (value === null || value === undefined) return "";
  let str = Array.isArray(value) ? value.join("; ") : String(value);
  if (/^[=+\-@]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
};

export const buildParticipantsCsv = (registrations = [], formFields = []) => {
  const fixedHeaders = [
    "Registration ID",
    "Participant Name",
    "Email",
    "Phone",
    "Ticket Category",
    "Status",
    "Registered At",
  ];

  const dynamicFields = formFields.map((f) => ({
    fieldId: f.fieldId,
    label: f.label,
  }));

  const headerRow = [...fixedHeaders, ...dynamicFields.map((f) => f.label)]
    .map(escapeCsvCell)
    .join(",");

  const rows = registrations.map((reg) => {
    const responseMap = new Map(
      (reg.responses || []).map((r) => [r.fieldId, r.value])
    );

    const fixedValues = [
      reg.registrationId,
      reg.participantName,
      reg.participantEmail,
      reg.participantPhone,
      reg.ticketCategoryName,
      reg.status,
      new Date(reg.createdAt).toISOString(),
    ];

    const dynamicValues = dynamicFields.map((f) => responseMap.get(f.fieldId) ?? "");

    return [...fixedValues, ...dynamicValues].map(escapeCsvCell).join(",");
  });

  return [headerRow, ...rows].join("\r\n");
};
