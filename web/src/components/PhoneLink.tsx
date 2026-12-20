import { business } from "@/config/business";

export function PhoneLink() {
  return (
    <a className="button phone-link" href={business.tel}>
      Call Now <span>{business.phone}</span>
    </a>
  );
}
