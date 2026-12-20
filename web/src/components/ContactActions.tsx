import { business } from "@/config/business";

function Icon({ phone }: { phone: boolean }) {
  return (
    <svg aria-hidden="true" focusable="false" width="20" height="20" viewBox="0 0 24 24"
      fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
      {phone ? <path d="M7 3H4a1 1 0 0 0-1 1C3 13.3 10.7 21 20 21a1 1 0 0 0 1-1v-3l-5-2-2 2a15 15 0 0 1-7-7l2-2z" /> :
        <><path d="M3 6a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3v9a3 3 0 0 1-3 3h-8l-6 3v-4a3 3 0 0 1-1-2z" />
          <path d="M8 9h8M8 13h5" /></>}
    </svg>
  );
}

export function ContactActions({ mobile = false }: { mobile?: boolean }) {
  return (
    <div className={mobile ? "contact-actions mobile-actions" : "contact-actions desktop-actions"}
      role="group" aria-label="Quick contact">
      <a href={business.tel} className="call-action">
        <Icon phone /><span>Call{!mobile && <span className="contact-number"> {business.phone}</span>}</span>
      </a>
      <a href={business.sms} className="text-action"><Icon phone={false} />Text us</a>
    </div>
  );
}
