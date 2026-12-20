import { serviceNames } from "@/lib/request-options";
import { ProjectPhotos } from "./ProjectPhotos";

// A dialog form cannot transmit data before the intake adapter is enabled.
type Props = { options?: string[]; embedded?: boolean; directory?: boolean };
export function EstimateForm({ options, embedded, directory }: Props) {
  return (
    <section id={embedded ? "project-form" : "request-estimate"} className="shell estimate">
      <div>
        <div className="eyebrow">Your project</div>
        <div className="estimate-title">Request an estimate</div>
        <p>Describe the work and include a photo if it helps show the space or the problem.</p>
        <p className="sample-note">Test form. Use sample details only. Nothing will be sent.</p>
      </div>
      <form method="dialog" autoComplete="off" aria-label="Request an estimate">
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
        <label>Phone or email<input name="contact" type="text" required maxLength={254} /></label>
        <label>How should we reply?
          <select name="reply" required defaultValue="">
            <option value="" disabled>Select a reply method</option>
            <option>Call</option><option>SMS</option><option>Email</option>
          </select>
        </label>
        <label>ZIP code<input name="zip" type="text" inputMode="numeric" pattern="[0-9]{5}" maxLength={5} required /></label>
        <label>Name (optional)<input name="name" type="text" maxLength={100} /></label>
        <label className="wide">Project details<textarea name="message" maxLength={4000} rows={3} required /></label>
        <ProjectPhotos />
        <div className="wide">
          <button className="button" type="button" disabled>Request an estimate</button>
          <p className="confirmation-note">A request does not confirm a price or appointment.</p>
        </div>
      </form>
    </section>
  );
}
