import Link from "next/link";
import type { Metadata } from "next";
import { AuxiliaryNavigation } from "@/components/PageSeo";
import { PhoneLink } from "@/components/PhoneLink";
import { PageIntro } from "@/components/PageIntro";

export const metadata: Metadata = {
  title: "Thank you for your request",
  robots: { index: false, follow: false },
};

export default async function ThankYou({ searchParams }: PageProps<"/thank-you">) {
  const query = await searchParams;
  const demo = query.demo === "1";
  const partner = query.partner === "1";
  const title = demo ? "Test request complete" : "Thank you for your request";
  return (
    <>
      <AuxiliaryNavigation path="/thank-you/" title={title} />
      <PageIntro eyebrow={demo ? "Local test" : partner ? "Partnerships" : "Your project"}
        title={title}
        description={demo ? "Your sample stayed in this test. No message or appointment was created." :
          partner ? "Your partnership request is saved for review." :
          "Your request is saved. Tim will review the details and follow up using your preferred contact method. A price and appointment still need confirmation."}>
        {!demo && <PhoneLink />}
        <p className="back-home"><Link href="/" prefetch={false}>Return to the homepage</Link></p>
      </PageIntro>
    </>
  );
}
