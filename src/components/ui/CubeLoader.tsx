"use client";

import Image from "next/image";
import "./cube-loader.css";

type CubeLoaderProps = {
  label?: string;
  fullScreen?: boolean;
  size?: "sm" | "md" | "lg";
};

export default function CubeLoader({
  label = "Loading...",
  fullScreen = false,
  size = "md",
}: CubeLoaderProps) {
  return (
    <div
      className={`yhms-cube-loader ${fullScreen ? "yhms-cube-loader--screen" : ""}`}
      role="status"
      aria-live="polite"
      aria-label={label || "Loading"}
    >
      <div
        className={`yhms-loader-stage yhms-loader-stage--${size}`}
        aria-hidden="true"
      >
        <div className="yhms-loader-aura" />

        <div className="yhms-loader-orbit yhms-loader-orbit--outer">
          <span className="yhms-orbit-dot yhms-orbit-dot--one" />
          <span className="yhms-orbit-dot yhms-orbit-dot--two" />
        </div>

        <div className="yhms-loader-orbit yhms-loader-orbit--inner" />

        <div className="yhms-loader-logo">
          <Image
            src="/YalerimaHifzManagement.png"
            alt=""
            width={100}
            height={100}
            priority
            className="yhms-loader-logo-image"
          />
        </div>

        <div className="yhms-loader-cube yhms-loader-cube--one">
          <span className="yhms-mini-face yhms-mini-face--front" />
          <span className="yhms-mini-face yhms-mini-face--back" />
          <span className="yhms-mini-face yhms-mini-face--right" />
          <span className="yhms-mini-face yhms-mini-face--left" />
          <span className="yhms-mini-face yhms-mini-face--top" />
          <span className="yhms-mini-face yhms-mini-face--bottom" />
        </div>

        <div className="yhms-loader-cube yhms-loader-cube--two">
          <span className="yhms-mini-face yhms-mini-face--front" />
          <span className="yhms-mini-face yhms-mini-face--back" />
          <span className="yhms-mini-face yhms-mini-face--right" />
          <span className="yhms-mini-face yhms-mini-face--left" />
          <span className="yhms-mini-face yhms-mini-face--top" />
          <span className="yhms-mini-face yhms-mini-face--bottom" />
        </div>

        <div className="yhms-loader-cube yhms-loader-cube--three">
          <span className="yhms-mini-face yhms-mini-face--front" />
          <span className="yhms-mini-face yhms-mini-face--back" />
          <span className="yhms-mini-face yhms-mini-face--right" />
          <span className="yhms-mini-face yhms-mini-face--left" />
          <span className="yhms-mini-face yhms-mini-face--top" />
          <span className="yhms-mini-face yhms-mini-face--bottom" />
        </div>
      </div>

      {label && (
        <p className="yhms-cube-label">
          <span className="yhms-loader-label-text">{label}</span>
          <span className="yhms-loader-ellipsis" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
        </p>
      )}
    </div>
  );
}
