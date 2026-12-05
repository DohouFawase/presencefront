"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { PartyPopper, RotateCcw, Sparkles, X } from "lucide-react";

import { Button } from "@/components/ui/button";

const balloons = [
  { x: "8%", color: "#ef476f", duration: "8s", delay: "0s" },
  { x: "18%", color: "#ffd166", duration: "10s", delay: "1s" },
  { x: "28%", color: "#06d6a0", duration: "9s", delay: "2s" },
  { x: "38%", color: "#118ab2", duration: "11s", delay: "0.5s" },
  { x: "49%", color: "#9b5de5", duration: "8.5s", delay: "1.5s" },
  { x: "60%", color: "#f15bb5", duration: "10.5s", delay: "2.5s" },
  { x: "70%", color: "#00bbf9", duration: "9.5s", delay: "0.8s" },
  { x: "80%", color: "#f9844a", duration: "11.5s", delay: "1.8s" },
  { x: "90%", color: "#80b918", duration: "8.8s", delay: "0.3s" },
];

function isBirthdayToday(birthDate: string | null | undefined) {
  if (!birthDate || !/^\d{4}-\d{2}-\d{2}/.test(birthDate)) return false;
  const now = new Date();
  return birthDate.slice(5, 10) === `${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

function subscribeToLocalDayChange(callback: () => void) {
  let timeout: ReturnType<typeof setTimeout>;
  const scheduleNextDay = () => {
    const now = new Date();
    const nextMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    timeout = setTimeout(() => {
      callback();
      scheduleNextDay();
    }, Math.max(1000, nextMidnight.getTime() - now.getTime() + 50));
  };
  scheduleNextDay();
  return () => clearTimeout(timeout);
}

export function BirthdayCelebration({ birthDate }: { birthDate?: string | null }) {
  const getSnapshot = useCallback(() => isBirthdayToday(birthDate), [birthDate]);
  const isBirthday = useSyncExternalStore(subscribeToLocalDayChange, getSnapshot, () => false);
  const [isOpen, setIsOpen] = useState(false);
  const [session, setSession] = useState(0);
  const [popped, setPopped] = useState<number[]>([]);

  useEffect(() => {
    if (!isOpen) return;
    const timer = setTimeout(() => setIsOpen(false), 12_000);
    return () => clearTimeout(timer);
  }, [isOpen, session]);

  if (!isBirthday) return null;

  function replay() {
    setPopped([]);
    setSession((value) => value + 1);
    setIsOpen(true);
  }

  return (
    <>
      <Button type="button" size="sm" variant="outline" onClick={replay} className="birthday-nav-button cursor-pointer border-primary/30 bg-primary/5 text-primary hover:bg-primary/10">
        <PartyPopper aria-hidden="true" />
        <span className="hidden sm:inline">Joyeux anniversaire !</span>
        <span className="sm:hidden">Joyeux anniv.</span>
      </Button>
      {isOpen && <div className="birthday-overlay" role="presentation" onClick={() => setIsOpen(false)}>
        <section className="birthday-dialog" role="dialog" aria-modal="true" aria-labelledby="birthday-title" onClick={(event) => event.stopPropagation()}>
          <Button type="button" variant="ghost" size="icon" aria-label="Fermer les ballons" onClick={() => setIsOpen(false)} className="birthday-close cursor-pointer"><X aria-hidden="true" /></Button>
          <div className="birthday-message">
            <span className="birthday-sparkles"><Sparkles aria-hidden="true" /></span>
            <h2 id="birthday-title">Joyeux anniversaire !</h2>
            <p>Clique sur les ballons pour les faire éclater. La fête continue encore quelques secondes !</p>
            <Button type="button" variant="outline" size="sm" onClick={replay} className="mt-3 cursor-pointer"><RotateCcw aria-hidden="true" />Rejouer</Button>
          </div>
          <div className="birthday-balloons" key={session} aria-label="Ballons à éclater">
            {balloons.map((balloon, index) => <button
              key={`${session}-${index}`}
              type="button"
              className={`birthday-balloon ${popped.includes(index) ? "is-popped" : ""}`}
              style={{ "--balloon-x": balloon.x, "--balloon-color": balloon.color, "--balloon-duration": balloon.duration, "--balloon-delay": balloon.delay } as React.CSSProperties}
              aria-label={popped.includes(index) ? "Ballon éclaté" : "Éclater ce ballon"}
              disabled={popped.includes(index)}
              onClick={() => setPopped((current) => [...current, index])}
            >
              {popped.includes(index) ? <span className="birthday-pop-spark">✦</span> : <><span className="birthday-balloon-body" /><span className="birthday-balloon-knot" /><span className="birthday-balloon-string" /></>}
            </button>)}
          </div>
        </section>
      </div>}
    </>
  );
}
