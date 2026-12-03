"use client";

import { LoaderCircle } from "lucide-react";

interface ActionSpinnerProps {
  size?: number;
  className?: string;
  label?: string;
}

export default function ActionSpinner({
  size = 16,
  className = "",
  label,
}: ActionSpinnerProps) {
  return (
    <span className={`inline-flex items-center gap-1.5 ${className}`}>
      <LoaderCircle
        size={size}
        className="animate-spin"
        aria-hidden="true"
      />
      {label && <span className="text-sm">{label}</span>}
    </span>
  );
}