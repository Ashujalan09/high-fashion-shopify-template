export interface ContactMessageFieldErrors {
  email?: string;
  message?: string;
  name?: string;
}

export type ContactMessageResult =
  | { fieldErrors: ContactMessageFieldErrors; status: "invalid" }
  | { mailto: string; status: "ready" };
