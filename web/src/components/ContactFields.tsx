"use client";

import { useState } from "react";
import { leadPhone, validLeadEmail } from "@/lib/lead-contact";

export function ContactFields() {
  const [canCall, setCanCall] = useState(false);
  const [reply, setReply] = useState("Email");
  return <>
    <label className="wide">Email address
      <input name="email" type="email" required autoComplete="email" maxLength={254}
        autoCapitalize="none" spellCheck={false} onInput={event => {
          const input = event.currentTarget;
          input.setCustomValidity(!input.value || validLeadEmail(input.value.trim()) ? "" : "Enter a valid email address.");
        }} />
    </label>
    <label>Phone number (optional)
      <input name="phone" type="tel" autoComplete="tel" maxLength={25} onInput={event => {
        const input = event.currentTarget;
        const number = input.value.trim();
        const valid = !!leadPhone(number);
        input.setCustomValidity(!number || valid ? "" : "Enter a US phone number or leave this field blank.");
        setCanCall(valid);
        if (!valid) setReply("Email");
      }} />
    </label>
    <label>How should we reply?
      <select name="reply" required value={reply} onChange={event => setReply(event.currentTarget.value)}>
        <option>Email</option>
        <option disabled={!canCall}>Call</option>
        <option disabled={!canCall}>SMS</option>
      </select>
    </label>
  </>;
}
