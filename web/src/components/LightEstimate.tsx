import Link from "next/link";
import { rates, dollars } from "@/lib/light-estimate";

// Rates and input labels are part of the original, server-rendered document.
// The browser module enables only local arithmetic. This is not a lead form.
export function LightEstimate() {
  return (
    <div className="gh-lights-grid" data-light-estimate="">
      <div className="gh-lights-card">
        <fieldset className="gh-lights-fields" disabled>
          <legend>Length estimate</legend>
          <label htmlFor="gh-lights-stories">House height</label>
          <select id="gh-lights-stories" defaultValue="1">
            <option value="1">One story — {dollars(rates[1])}/ft</option>
            <option value="2">Two stories — {dollars(rates[2])}/ft</option>
          </select>
          <label htmlFor="gh-lights-feet">Linear feet</label>
          <input id="gh-lights-feet" type="text" inputMode="decimal" maxLength={64}
            autoComplete="off" aria-describedby="gh-lights-feet-note gh-lights-error" />
          <p id="gh-lights-feet-note" className="gh-lights-help">Enter the length, for example 100 or 125.5 feet.</p>
          <div className="gh-lights-actions">
            <button type="button" data-calculate="">Calculate estimate</button>
            <button type="button" data-reset="">Reset</button>
          </div>
        </fieldset>
        <p id="gh-lights-error" className="gh-lights-error" role="alert" />
        <noscript>The calculator needs JavaScript.</noscript>
      </div>
      <aside className="gh-lights-card gh-lights-result" aria-label="Your estimate">
        <h3>Your estimate</h3>
        <div role="status" aria-live="polite" aria-atomic="true">
          <p data-equation="">Enter the house height and length.</p>
          <p className="gh-lights-total">—</p>
        </div>
        <p>Estimate only. We can provide an exact estimate on-site.</p>
        <Link className="gh-btn gh-request" href="/contact/#gh-request-section" prefetch={false}>Request an Estimate</Link>
        <details hidden>
          <summary>Review estimate text</summary>
          <label htmlFor="gh-lights-summary">Estimate details</label>
          <textarea id="gh-lights-summary" readOnly rows={6} />
          <p className="gh-lights-help">You can copy these details into your request. They are not sent automatically.</p>
        </details>
      </aside>
    </div>
  );
}
