// The CRM accepts a single mailbox with a public-style domain. Match its
// input rules before placing a lead in the retry queue.
export function validLeadEmail(value: string) {
  if (value.length > 254 || /\s/.test(value)) return false;
  const [mailbox, domain, extra] = value.split("@");
  if (!mailbox || !domain || extra !== undefined || mailbox.endsWith("'")) return false;
  return /^[a-z0-9_+'-]+(?:\.[a-z0-9_+'-]+)*$/i.test(mailbox) &&
    /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/i.test(domain);
}

export function leadPhone(value: string) {
  if (value.length > 25 || !/^(?:\+1)?[0-9 .()-]+$/.test(value)) return;
  const digits = value.replace(/\D/g, "").replace(/^1(?=\d{10}$)/, "");
  if (/^[2-9]\d{2}[2-9]\d{6}$/.test(digits)) return "+1" + digits;
}
