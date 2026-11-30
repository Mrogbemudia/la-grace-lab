// The app owns the list of admin commands (ADR-002). n8n only shows this text.
export const ADMIN_COMMANDS = [
  { command: "/start", description: "Register as admin (you will be asked to share your phone number)" },
  { command: "/help", description: "Show this list" },
] as const;

export function helpText(): string {
  return "Available commands:\n" + ADMIN_COMMANDS.map((c) => `${c.command} - ${c.description}`).join("\n");
}
