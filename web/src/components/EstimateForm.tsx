import { serviceNames } from "@/lib/request-options";
import { LeadForm } from "./LeadForm";
import { ContactFields } from "./ContactFields";
import { ProjectPhotos } from "./ProjectPhotos";

type Props = { options?: string[]; embedded?: boolean; directory?: boolean; contact?: boolean };
export function EstimateForm(props: Props) {
  return (
    <div className="enhance" data-estimate-root={JSON.stringify(props)}>
      <EstimateFields {...props} />
    </div>
  );
}

export function EstimateFields({ options, embedded, directory, contact }: Props) {
  return (
    <section id={embedded ? "project-form" : "request-estimate"} className="shell estimate">
      {(!embedded || contact) && <div>
        <div className="eyebrow">Your project</div>
        <div className="estimate-title">Request an estimate</div>
        <p>Describe the work and include a photo if it helps show the space or the problem.</p>
      </div>}
      <LeadForm>
        {directory && <label className="wide">Which service do you need?
          <select name="service" defaultValue="">
            <option value="">Choose a service</option>
            {serviceNames().map(name => <option key={name}>{name}</option>)}
            <option>Not sure yet</option>
          </select>
        </label>}
        {!!options?.length && (
          <fieldset className="wide">
            <legend>What do you need?</legend>
            {options.map(option => (
              <label key={option}><input type="radio" name="work" value={option} />{option}</label>
            ))}
          </fieldset>
        )}
        <ContactFields />
        <label>ZIP code<input name="zip" type="text" inputMode="numeric" pattern="[0-9]{5}" maxLength={5} required /></label>
        <label>Name (optional)<input name="name" type="text" maxLength={100} /></label>
        <label className="wide">Project details<textarea name="message" maxLength={4000} rows={3} required /></label>
        <ProjectPhotos />
      </LeadForm>
    </section>
  );
}
