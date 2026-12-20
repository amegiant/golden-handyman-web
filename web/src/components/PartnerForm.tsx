import { LeadForm } from "./LeadForm";
import { ContactFields } from "./ContactFields";

export function PartnerForm() {
  return (
    <LeadForm label="Send partnership request" partner>
      <input type="hidden" name="intent" value="partner" />
      <label className="wide">Company<input name="company" autoComplete="organization" maxLength={120} required /></label>
      <ContactFields />
      <label className="wide">What does your company do?
        <textarea name="message" rows={3} maxLength={1500} required />
      </label>
      <label className="wide">How many properties do you manage?
        <input type="number" name="properties" inputMode="numeric" min={0} max={9999999} step={1} required />
        <small>Enter 0 if you don’t manage properties.</small>
      </label>
    </LeadForm>
  );
}
