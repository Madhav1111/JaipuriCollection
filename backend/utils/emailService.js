const { Resend } = require("resend");

const resend = new Resend(process.env.RESEND_API_KEY);

// ==========================================
// SEND EMAIL
// ==========================================

const sendEmail = async ({ to, subject, html }) => {
  try {
    if (!process.env.RESEND_API_KEY) {
      throw new Error("RESEND_API_KEY is not configured.");
    }

    if (!process.env.EMAIL_FROM) {
      throw new Error("EMAIL_FROM is not configured.");
    }

    const { data, error } = await resend.emails.send({
      from: process.env.EMAIL_FROM,
      to,
      subject,
      html,
    });

    if (error) {
      console.error("Resend email error:", error);
      throw new Error("Email could not be sent.");
    }

    return data;
  } catch (error) {
    console.error("Send email error:", error.message);
    throw error;
  }
};

module.exports = sendEmail;