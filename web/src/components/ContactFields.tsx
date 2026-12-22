"use client";

import { leadPhone, validLeadEmail } from "@/lib/lead-contact";

// Requests are answered by email, so that is the one contact every form needs.
// The form takes the details and does not ask how to reply.
export function EmailField() {
  return <>
    <input type="hidden" name="reply" value="Email" />
    <label>Email address
      <input name="email" type="email" required autoComplete="email" maxLength={254}
        autoCapitalize="none" spellCheck={false} onInput={event => {
          const input = event.currentTarget;
          input.setCustomValidity(!input.value || validLeadEmail(input.value.trim()) ? "" : "Enter a valid email address.");
        }} />
    </label>
  </>;
}

export function PhoneField() {
  return (
    <label>Phone number (optional)
      <input name="phone" type="tel" autoComplete="tel" maxLength={25} onInput={event => {
        const input = event.currentTarget;
        const number = input.value.trim();
        input.setCustomValidity(!number || leadPhone(number) ? "" : "Enter a US phone number or leave this field blank.");
      }} />
    </label>
  );
}

export const ContactFields = () => <><EmailField /><PhoneField /></>;
