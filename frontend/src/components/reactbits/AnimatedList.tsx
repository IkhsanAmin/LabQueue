"use client";

import { AnimatePresence, motion } from "motion/react";
import type { ReactNode } from "react";

export function AnimatedList({
  items,
  className,
}: {
  items: { key: string | number; node: ReactNode }[];
  className?: string;
}) {
  return (
    <div className={className}>
      <AnimatePresence initial={false} mode="popLayout">
        {items.map((item, idx) => (
          <motion.div
            key={item.key}
            layout
            initial={{ opacity: 0, y: 10, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.98 }}
            transition={{
              duration: 0.2,
              delay: Math.min(idx * 0.03, 0.15),
              ease: "easeOut",
            }}
          >
            {item.node}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
