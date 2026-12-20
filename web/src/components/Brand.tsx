import Image from "next/image";
import Link from "next/link";
import { business } from "@/config/business";

export function Brand() {
  return (
    <Link href="/" prefetch={false} className="brand" aria-label={`${business.name} home`}>
      <Image
        src="/wp-content/uploads/2025/01/cropped-Tim_golden_Hands_logo-05-150x150.png"
        width={52}
        height={52}
        alt=""
        unoptimized
      />
      <span>TIM GOLDEN<br /><b>HANDS</b></span>
    </Link>
  );
}
