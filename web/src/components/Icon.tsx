import { icons, type IconName } from "@/config/icons";

export function Icon({ name, size = 24 }: { name: IconName; size?: number }) {
  return <svg className="icon" viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor"
    strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"
    dangerouslySetInnerHTML={{ __html: icons[name] }} />;
}

export function RoundIcon({ name }: { name: IconName }) {
  return <span className="round-icon"><Icon name={name} /></span>;
}
