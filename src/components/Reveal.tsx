"use client";
import { motion, useReducedMotion } from "motion/react";

export function Reveal({ children, className }: { children: React.ReactNode; className?: string }) {
  const reduced = useReducedMotion();
  // Starts slightly offset but visible, so content is readable even without JavaScript.
  return (
    <motion.div className={className} initial={false} whileInView={reduced ? undefined : { y: [24, 0], opacity: [0.4, 1] }} viewport={{ once: true, margin: "-60px" }} transition={{ duration: 0.8, ease: [0.2, 0.7, 0.2, 1] }}>
      {children}
    </motion.div>
  );
}
