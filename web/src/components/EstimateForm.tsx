// Until the intake adapter is installed, the form must never send a request.
// A dialog form has no network submission, even without JavaScript.
export function EstimateForm({ options, embedded }: { options?: string[]; embedded?: boolean }) {
  return (
    <section id={embedded ? "project-form" : "request-estimate"} className="shell estimate">
      <div>
        <div className="eyebrow">Your project</div>
        <div className="estimate-title">Request an estimate</div>
        <p>Test form. Use sample details only. Nothing will be sent.</p>
      </div>
      <form method="dialog" autoComplete="off" aria-label="Request an estimate">
        {!!options?.length && (
          <fieldset className="wide">
            <legend>What do you need?</legend>
            {options.map(option => (
              <label key={option}><input type="checkbox" name="work" value={option} />{option}</label>
            ))}
          </fieldset>
        )}
        <label>Phone or email<input type="text" required maxLength={254} /></label>
        <label>ZIP code<input type="text" inputMode="numeric" pattern="[0-9]{5}" maxLength={5} required /></label>
        <label>Name (optional)<input type="text" maxLength={100} /></label>
        <label>How should we reply?
          <select required defaultValue="">
            <option value="" disabled>Select a reply method</option>
            <option>Call</option><option>SMS</option><option>Email</option>
          </select>
        </label>
        <label className="wide">Project details<textarea maxLength={4000} rows={4} required /></label>
        <label className="wide">Photos (up to 5)<input type="file" accept="image/jpeg,image/png,image/webp" multiple /></label>
        <div className="wide">
          <button className="button" type="button" disabled>Request an estimate</button>
          <p>A request does not confirm a price or appointment.</p>
        </div>
      </form>
    </section>
  );
}
