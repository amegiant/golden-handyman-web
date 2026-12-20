import type { Metadata } from "next";
import { PageIntro } from "@/components/PageIntro";
import { PhoneLink } from "@/components/PhoneLink";
import { business } from "@/config/business";

export const metadata: Metadata = {
  title: `Garbage Disposal Installation Denver | ${business.name}`,
};

export default function DisposalPage() {
  return (
    <PageIntro
      eyebrow="Denver area handyman services"
      title="Garbage Disposal Installation and Replacement in Denver"
      description="Fit a compatible disposal to your kitchen sink."
    >
      <PhoneLink />
    </PageIntro>
  );
}
