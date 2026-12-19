"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowRight } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { Button } from "@/components/ui/button";
import styles from "./shimmer-button.module.css";

interface ShimmerButtonProps {
  href: string;
  children: ReactNode;
}

export function ShimmerButton({ href, children }: ShimmerButtonProps) {
  const reduceMotion = useReducedMotion();

  return (
    <motion.span
      className={styles.wrapper}
      whileHover={reduceMotion ? undefined : { scale: 1.025 }}
      whileTap={reduceMotion ? undefined : { scale: 0.98 }}
      transition={{ type: "spring", stiffness: 380, damping: 26 }}
    >
      <Button
        className={`${styles.button} h-12 px-6 text-sm`}
        nativeButton={false}
        render={<Link href={href} />}
        role="link"
        size="lg"
      >
        <span className={styles.content}>
          {children}
          <ArrowRight aria-hidden="true" size={16} />
        </span>
      </Button>
    </motion.span>
  );
}
