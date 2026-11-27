"use client";

import { useEffect, useState } from "react";
import { useSpring } from "motion/react";

export function CountUp({
  to,
  decimals = 0,
  suffix = "",
}: {
  to: number;
  decimals?: number;
  suffix?: string;
}) {
  const spring = useSpring(to, { stiffness: 120, damping: 20 });
  const [display, setDisplay] = useState(() => to.toFixed(decimals));

  useEffect(() => {
    spring.set(to);
  }, [spring, to]);

  useEffect(() => {
    const unsubscribe = spring.on("change", latest => {
      setDisplay(Number(latest).toFixed(decimals));
    });
    return () => unsubscribe();
  }, [spring, decimals]);

  return (
    <span>
      {display}
      {suffix}
    </span>
  );
}
