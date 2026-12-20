import { PageIntro } from "@/components/PageIntro";
import { PhoneLink } from "@/components/PhoneLink";

export default function NotFound() {
  return (
    <PageIntro
      eyebrow="404"
      title="Page not found"
      description="Search our services or call to discuss your project."
    >
      <form className="search-row missing-search" action="/search/" method="get" role="search" aria-label="Find a service">
        <input type="search" name="q" placeholder="Search services" aria-label="Find a service" maxLength={200} required />
        <button type="submit">Search</button>
      </form>
      <PhoneLink />
    </PageIntro>
  );
}
