const BREVO_API_URL = "https://api.brevo.com/v3/smtp/email";

const sendEmail = async ({ to, subject, html }) => {
  const apiKey = process.env.BREVO_API_KEY;
  const fromEmail = process.env.EMAIL_FROM || "noreply@eventmint.app";

  if (!apiKey) {
    console.warn("BREVO_API_KEY not set. Skipping confirmation email.");
    return { success: false, skipped: true };
  }

  try {
    const response = await fetch(BREVO_API_URL, {
      method: "POST",
      headers: {
        accept: "application/json",
        "api-key": apiKey,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        sender: { name: "EventMint", email: fromEmail },
        to: [{ email: to }],
        subject,
        htmlContent: html,
      }),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      console.error("Brevo API error:", response.status, errorData);
      return { success: false };
    }

    return { success: true };
  } catch (error) {
    console.error("Failed to send email:", error.message);
    return { success: false };
  }
};

export const sendRegistrationConfirmationEmail = async ({
  toEmail,
  participantName,
  registrationId,
  eventName,
  eventDate,
  startTime,
  endTime,
  venue,
  ticketCategoryName,
  organizationName,
}) => {
  if (!toEmail) return { success: false };

  const formattedDate = new Date(eventDate).toLocaleDateString("en-US", {
    weekday: "short",
    month: "long",
    day: "numeric",
    year: "numeric",
  });

  return sendEmail({
    to: toEmail,
    subject: `Registration Confirmed: ${eventName} (${registrationId})`,
    html: `
      <div style="font-family: Arial, sans-serif; padding: 24px; color: #18181b; max-width: 600px; margin: 0 auto; border: 1px solid #e4e4e7; border-radius: 8px;">
        <h2 style="margin-top: 0; color: #047857;">Registration Confirmed</h2>
        <p>Hi ${participantName || "Participant"},</p>
        <p>Your free registration for <strong>${eventName}</strong> is confirmed.</p>
        <div style="background-color: #fafaf9; padding: 16px; border-radius: 6px; border: 1px solid #e4e4e7; margin: 20px 0;">
          <p style="margin: 4px 0;"><strong>Registration ID:</strong> ${registrationId}</p>
          <p style="margin: 4px 0;"><strong>Ticket Category:</strong> ${ticketCategoryName}</p>
          <p style="margin: 4px 0;"><strong>Date:</strong> ${formattedDate}</p>
          <p style="margin: 4px 0;"><strong>Time:</strong> ${startTime} - ${endTime}</p>
          <p style="margin: 4px 0;"><strong>Location:</strong> ${venue}</p>
        </div>
        <p style="color: #52525b; font-size: 13px;">Hosted by ${organizationName || "Event Organizer"}</p>
      </div>
    `,
  });
};
