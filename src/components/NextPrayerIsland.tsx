
"use client";

import { useEffect, useState } from "react";

type PrayerTimes = {
  Fajr: string;
  Dhuhr: string;
  Asr: string;
  Maghrib: string;
  Isha: string;
};

type NextPrayer = {
  name: string;
  time: string;
  date: string;
};

const CITY = "Abuja";
const COUNTRY = "Nigeria";

// AlAdhan's standard city-based endpoint does not normally require an API key.
export default function NextPrayerIsland() {
  const [nextPrayer, setNextPrayer] = useState<NextPrayer | null>(null);
  const [countdown, setCountdown] = useState("");
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;
    // The interval is created below and cleaned up when this effect ends.

    async function loadPrayerTimes() {
      try {
        setError(false);

        const now = new Date();
        const date = [
          now.getDate().toString().padStart(2, "0"),
          (now.getMonth() + 1).toString().padStart(2, "0"),
          now.getFullYear(),
        ].join("-");

        const url = new URL(
          `https://api.aladhan.com/v1/timingsByCity/${date}`,
        );
        url.searchParams.set("city", CITY);
        url.searchParams.set("country", COUNTRY);
        url.searchParams.set("method", "3");

        const response = await fetch(url.toString(), {
          cache: "no-store",
        });

        if (!response.ok) throw new Error("Prayer times unavailable");

        const result = await response.json();
        const times = result?.data?.timings as PrayerTimes | undefined;

        if (!times) throw new Error("Invalid prayer-time response");

        const prayerNames = [
          ["Fajr", "Fajr"],
          ["Dhuhr", "Dhuhr"],
          ["Asr", "Asr"],
          ["Maghrib", "Maghrib"],
          ["Isha", "Isha"],
        ] as const;

        const current = new Date();
        const candidates = prayerNames.map(([key, name]) => {
          const hhmm = times[key].match(/\d{1,2}:\d{2}/)?.[0];
          if (!hhmm) throw new Error("Invalid prayer time");

          const [hours, minutes] = hhmm.split(":").map(Number);
          const prayerDate = new Date(current);
          prayerDate.setHours(hours, minutes, 0, 0);

          return { name, time: hhmm, date: prayerDate };
        });

        let upcoming = candidates.find((prayer) => prayer.date > current);

        if (!upcoming) {
          const tomorrow = new Date(current);
          tomorrow.setDate(tomorrow.getDate() + 1);

          const tomorrowDate = [
            tomorrow.getDate().toString().padStart(2, "0"),
            (tomorrow.getMonth() + 1).toString().padStart(2, "0"),
            tomorrow.getFullYear(),
          ].join("-");

          const tomorrowUrl = new URL(
            `https://api.aladhan.com/v1/timingsByCity/${tomorrowDate}`,
          );
          tomorrowUrl.searchParams.set("city", CITY);
          tomorrowUrl.searchParams.set("country", COUNTRY);
          tomorrowUrl.searchParams.set("method", "3");

          const tomorrowResponse = await fetch(tomorrowUrl.toString(), {
            cache: "no-store",
          });

          if (!tomorrowResponse.ok) throw new Error("Tomorrow's times unavailable");

          const tomorrowResult = await tomorrowResponse.json();
          const tomorrowTimes = tomorrowResult?.data?.timings as
            | PrayerTimes
            | undefined;

          if (!tomorrowTimes) throw new Error("Invalid tomorrow response");

          const fajr = tomorrowTimes.Fajr.match(/\d{1,2}:\d{2}/)?.[0];
          if (!fajr) throw new Error("Invalid Fajr time");

          const [hours, minutes] = fajr.split(":").map(Number);
          const fajrDate = new Date(tomorrow);
          fajrDate.setHours(hours, minutes, 0, 0);

          upcoming = { name: "Fajr", time: fajr, date: fajrDate };
        }

        if (!active || !upcoming) return;

        setNextPrayer({
          name: upcoming.name,
          time: upcoming.time,
          date: upcoming.date.toISOString(),
        });
      } catch {
        if (active) setError(true);
      }
    }

    void loadPrayerTimes();

    const timer = setInterval(() => {
      if (!active) return;

      setNextPrayer((current) => {
        if (!current) return current;

        const remaining = new Date(current.date).getTime() - Date.now();

        if (remaining <= 0) {
          // Refresh after the prayer time so the island advances automatically.
          void loadPrayerTimes();
          return current;
        }

        const totalSeconds = Math.floor(remaining / 1000);
        const hours = Math.floor(totalSeconds / 3600);
        const minutes = Math.floor((totalSeconds % 3600) / 60);
        const seconds = totalSeconds % 60;

        setCountdown(
          `${hours.toString().padStart(2, "0")}:${minutes
            .toString()
            .padStart(2, "0")}:${seconds.toString().padStart(2, "0")}`,
        );

        return current;
      });
    }, 1000);

    return () => {
      active = false;
      if (timer) clearInterval(timer);
    };
  }, []);

  return (
    <section
      aria-label="Next prayer time"
      className="mx-auto mt-8 w-full max-w-xl rounded-2xl border border-white/60 bg-white/75 p-4 shadow-lg shadow-blue-900/5 backdrop-blur-xl sm:p-5"
    >
      <div className="flex items-center gap-4">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-blue-600 text-xl text-white shadow-md shadow-blue-600/20">
          ☾
        </div>

        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Next prayer · {CITY}
          </p>

          {error ? (
            <p className="mt-1 text-sm text-slate-600">
              Prayer times are temporarily unavailable.
            </p>
          ) : nextPrayer ? (
            <>
              <h2 className="mt-0.5 text-xl font-bold text-slate-900">
                {nextPrayer.name}
                <span className="ml-2 text-base font-semibold text-blue-600">
                  {nextPrayer.time}
                </span>
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Time remaining{" "}
                <span className="font-semibold tabular-nums text-blue-700">
                  {countdown || "Calculating…"}
                </span>
              </p>
            </>
          ) : (
            <p className="mt-1 text-sm text-slate-600">
              Loading the next prayer…
            </p>
          )}
        </div>

        <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-red-500 ring-4 ring-red-100" />
      </div>
    </section>
  );
}
