"use client";

import dynamic from "next/dynamic";

const YHMSChat = dynamic(() => import("./YHMSChat"), { ssr: false });

export default function ChatWrapper({ locale }: { locale: string }) {
  return <YHMSChat locale={locale} />;
}