"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { firstVisit } from "@/lib/attribution";

export function Visit() {
  const path = usePathname();
  useEffect(() => { firstVisit(); }, [path]);
  return null;
}
