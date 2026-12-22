import Link from "next/link";
import type { Metadata } from "next";
import { AuxiliaryNavigation } from "@/components/PageSeo";
import { business } from "@/config/business";
import { searchServices } from "@/lib/service-search";

export const metadata: Metadata = {
  title: `Search services | ${business.name}`,
  robots: { index: false, follow: true },
};

export default async function SearchResults({ searchParams }: PageProps<"/search">) {
  const q = (await searchParams).q;
  const query = typeof q === "string" ? q.trim().slice(0, 200) : "";
  const results = searchServices(query);
  return (
    <section className="shell search-results">
      <AuxiliaryNavigation path="/search/" title="Search services" />
      <h1>Search services</h1>
      <form className="search-row" action="/search/" method="get" role="search" aria-label="Search again">
        <input type="search" aria-label="Search again" name="q" defaultValue={query} maxLength={200} required />
        <button type="submit">Search</button>
      </form>
      {results.length ? (
        <ul className="search-list">
          {results.map(({ href, label }) => <li key={href}><a href={href}>{label}</a></li>)}
        </ul>
      ) : query ? (
        <p>No matching services. Try another word, or <Link href="/contact/#gh-request-section" prefetch={false}>tell us what you need</Link> and we’ll reply by email.</p>
      ) : <p>Enter a word to search, for example “leaky faucet”.</p>}
    </section>
  );
}
