"use client";

import type { ReactNode } from "react";
import { motion, useReducedMotion } from "motion/react";
import styles from "./AnimatedCard.module.css";

interface AnimatedCardProps {
  children: ReactNode;
  index: number;
}

export default function AnimatedCard({ children, index }: AnimatedCardProps) {
  const reduceMotion = useReducedMotion();

  return (
    <motion.div
      className={styles.card}
      initial={reduceMotion ? false : { opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{
        duration: reduceMotion ? 0.01 : 0.48,
        delay: reduceMotion ? 0 : Math.min(index * 0.07, 0.28),
        ease: [0.22, 1, 0.36, 1],
      }}
      whileHover={reduceMotion ? undefined : { y: -4 }}
      whileTap={reduceMotion ? undefined : { scale: 0.99 }}
    >
      {children}
    </motion.div>
  );
}
