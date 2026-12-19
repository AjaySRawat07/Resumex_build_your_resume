"use server";

import { auth } from "@clerk/nextjs/server";
import { createTransport } from "nodemailer";
import { z } from "zod";
import { feedbackAreas } from "@/lib/feedback";
import { retryAfter } from "@/server/security/request-limit";

const report = z.object({
  area: z.enum(feedbackAreas),
  message: z.string().trim().min(5).max(2000),
});

export async function sendFeedback(input: z.infer<typeof report>) {
  const { userId } = await auth();
  if (!userId) return { error: "Sign in to report an AI suggestion." };
  const parsed = report.safeParse(input);
  if (!parsed.success)
    return { error: "Choose a topic and enter 5–2,000 characters." };
  const user = process.env.FEEDBACK_EMAIL_USER?.trim();
  const pass = process.env.FEEDBACK_EMAIL_APP_PASSWORD?.replace(/\s/g, "");
  const to = process.env.FEEDBACK_EMAIL_TO?.trim() || user;
  if (
    !pass ||
    !z.email().safeParse(user).success ||
    !z.email().safeParse(to).success
  )
    return { error: "Feedback email is not configured yet. Please try later." };
  try {
    if (await retryAfter("feedback:" + userId, 3))
      return { error: "Please wait a minute before sending another report." };
    const mailer = createTransport({
      service: "gmail",
      auth: { user, pass },
      connectionTimeout: 8000,
      greetingTimeout: 8000,
      socketTimeout: 12000,
      disableFileAccess: true,
      disableUrlAccess: true,
    });
    await mailer.sendMail({
      from: user,
      to,
      subject: "Resumix feedback · " + parsed.data.area,
      text: parsed.data.message,
    });
    return { success: true };
  } catch {
    return {
      error: "Your feedback could not be sent. Please try again later.",
    };
  }
}
