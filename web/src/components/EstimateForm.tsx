import { LeadForm } from "./LeadForm";
import { ContactFields } from "./ContactFields";
import { ProjectPhotos } from "./ProjectPhotos";

type Props = { service?: string; embedded?: boolean; contact?: boolean };
export function EstimateForm(props: Props) {
  return (
    <div className="enhance" data-estimate-root={JSON.stringify(props)}>
      <EstimateFields {...props} />
    </div>
  );
}

export function EstimateFields({ service, embedded, contact }: Props) {
  return (
    <section id={embedded ? "project-form" : "request-estimate"} className="shell estimate">
      {(!embedded || contact) && <div>
        <div className="estimate-title">Request an estimate</div>
        <p>One job or a whole list, both are fine.</p>
      </div>}
      <LeadForm>
        {service && <input type="hidden" name="service" value={service} />}
        <label className="wide">Project details<textarea name="message" maxLength={4000} rows={4} required /></label>
        <ProjectPhotos />
        <ContactFields />
        <label>ZIP code<input name="zip" type="text" inputMode="numeric" autoComplete="postal-code" pattern="[0-9]{5}" maxLength={5} required /></label>
        <label>Name (optional)<input name="name" type="text" autoComplete="name" maxLength={100} /></label>
      </LeadForm>
    </section>
  );
}
