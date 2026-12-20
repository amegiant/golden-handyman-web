import type { Metadata } from "next";
import { PageIntro } from "@/components/PageIntro";
import { PhoneLink } from "@/components/PhoneLink";
import { business } from "@/config/business";

export const metadata: Metadata = {
  title: `Handyman in Denver | ${business.name}`,
};

export default function Home() {
  return (
    <PageIntro
      eyebrow={`${business.name} · Denver area`}
      title={<>Handyman Services <br /><em>in Denver</em></>}
      description="Your handyman in Denver for practical repairs and thoughtful home improvements. Tell us what you need — let’s get it done."
    >
      <PhoneLink />
    </PageIntro>
  );
}
