import { env } from "./env.ts";
import { logger } from "./logger.ts";

export interface EmailMessage {
  to: string;
  subject: string;
  text: string;
  html?: string;
}

export interface EmailAdapter {
  send(message: EmailMessage): Promise<{ id: string; provider: "resend" | "console" }>;
}

class ConsoleEmailAdapter implements EmailAdapter {
  async send(message: EmailMessage): Promise<{ id: string; provider: "resend" | "console" }> {
    logger.info(
      {
        emailTo: message.to,
        subject: message.subject,
      },
      "Email dispatched via console adapter",
    );
    return {
      id: `console_${Date.now()}`,
      provider: "console",
    };
  }
}

class ResendEmailAdapter implements EmailAdapter {
  private readonly fallback = new ConsoleEmailAdapter();

  async send(message: EmailMessage): Promise<{ id: string; provider: "resend" | "console" }> {
    if (!env.RESEND_API_KEY) {
      return this.fallback.send(message);
    }

    try {
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${env.RESEND_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: env.EMAIL_FROM,
          to: [message.to],
          subject: message.subject,
          text: message.text,
          html: message.html,
        }),
      });

      if (!response.ok) {
        throw new Error(`Resend API error ${response.status}`);
      }

      const data = (await response.json()) as { id: string };
      return { id: data.id, provider: "resend" };
    } catch (error) {
      logger.warn({ error }, "Resend dispatch failed, falling back to console adapter");
      return this.fallback.send(message);
    }
  }
}

export const emailAdapter: EmailAdapter = env.RESEND_API_KEY
  ? new ResendEmailAdapter()
  : new ConsoleEmailAdapter();
