"use client";

import { useState } from "react";
import { searchServices } from "@/lib/service-search";

// A plain anchor works in the small browser bundle, where Next's router is not loaded.
const requestForm = { href: "/contact/#gh-request-section" };

export function ServiceSearch() {
  const [query, setQuery] = useState("");
  const matches = searchServices(query);
  const show = query.trim().length > 0;

  return (
    <details className="service-search" data-panel="search">
      <summary aria-label="Search services" title="Search services">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <circle cx="10.5" cy="10.5" r="6.5" /><path d="m16 16 5 5" />
        </svg>
      </summary>
      <div className="search-panel">
        <form role="search" aria-label="Search services" action="/search/" method="get">
          <label htmlFor="service-query">Search services</label>
          <div className="search-row">
            <input id="service-query" name="q" type="search" maxLength={200} required
              autoComplete="off" placeholder="For example, leaky faucet" aria-describedby="search-status"
              onChange={event => setQuery(event.target.value)} />
            <button type="submit">Search</button>
          </div>
        </form>
        <p id="search-status" role="status">
          {!show ? "Enter a keyword and select Search." :
            matches.length ? `${matches.length} ${matches.length === 1 ? "result" : "results"}` : "No matching services. Try another word."}
        </p>
        {show && !matches.length && (
          <a className="all-results" {...requestForm}>Tell us what you need</a>
        )}
        {show && matches.length > 0 && (
          <ul className="search-list">
            {matches.slice(0, 6).map(({ href, label }) => <li key={href}><a href={href}>{label}</a></li>)}
          </ul>
        )}
        {matches.length > 6 && (
          <a className="all-results" href={`/search/?q=${encodeURIComponent(query)}`}>View all results →</a>
        )}
      </div>
    </details>
  );
}
