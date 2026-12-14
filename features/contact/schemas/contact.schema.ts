import { z } from "zod";

export const ContactSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(100, "Name too long"),
  email: z.string().trim().email("Invalid email address").max(254, "Email too long"),
  phone: z.string().trim().max(30, "Phone number too long").optional(),
  services: z.array(z.string().max(100)).max(20).optional(),
  message: z.string().trim().min(10, "Tell us a little more about what you need").max(2000, "Message too long"),
  /** Honeypot — hidden from people, so any value means a bot filled the form. */
  website: z.string().optional(),
});

export type ContactInput = z.infer<typeof ContactSchema>;
