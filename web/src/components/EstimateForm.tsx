import { LeadForm } from "./LeadForm";
import { EmailField, PhoneField } from "./ContactFields";
import { ProjectPhotos } from "./ProjectPhotos";

// The short form opens as one box. The other fields appear when the visitor
// starts to write, the required ones first. A browser without :has() shows all
// of them at once.
type Props = { service?: string; embedded?: boolean; contact?: boolean; short?: boolean };
export function EstimateForm(props: Props) {
  return (
    <div className="enhance" data-estimate-root={JSON.stringify(props)}>
      <EstimateFields {...props} />
    </div>
  );
}

export function EstimateFields({ service, embedded, contact, short }: Props) {
  const zip = <label>ZIP code<input name="zip" type="text" inputMode="numeric" autoComplete="postal-code" pattern="[0-9]{5}" maxLength={5} required /></label>;
  return (
    <section id={embedded ? "project-form" : "request-estimate"} className="shell estimate" data-short={short || undefined}>
      {(!embedded || contact) && <div>
        <div className="estimate-title">Request an estimate</div>
        <p>One job or a whole list, both are fine.</p>
      </div>}
      <LeadForm>
        {service && <input type="hidden" name="service" value={service} />}
        <label className="wide"><span>Project details</span><textarea name="message" maxLength={4000} rows={4} required
          placeholder={short ? "For example: patch a hole in the bedroom wall and hang a TV" : undefined} /></label>
        {short && <p className="wide form-next">Next: your email and ZIP code. Photos help, if you have them.</p>}
        {short ? <><EmailField />{zip}<ProjectPhotos /><PhoneField /></> : <><ProjectPhotos /><EmailField /><PhoneField />{zip}</>}
        <label>Name (optional)<input name="name" type="text" autoComplete="name" maxLength={100} /></label>
      </LeadForm>
    </section>
  );
}
