"use client";

import { useId } from "react";
import { Monitor, Moon, Sun } from "lucide-react";
import { MotionConfig, motion } from "motion/react";
import { useAppTheme } from "@/components/AppThemeProvider";

const PILIHAN_TEMA = [
  { nilai: "terang", label: "Terang", Ikon: Sun },
  { nilai: "gelap", label: "Gelap", Ikon: Moon },
  { nilai: "sistem", label: "Ikuti sistem", Ikon: Monitor },
] as const;

export default function ThemeSelector() {
  const { tema, aturTema } = useAppTheme();
  const idIndikator = useId();

  return (
    <MotionConfig reducedMotion="user">
      <div className="cn-theme-settings">
        <span className="cn-theme-label">Mode</span>
        <div aria-label="Mode tampilan" className="cn-theme-control" role="group">
          {PILIHAN_TEMA.map(({ nilai, label, Ikon }) => (
            <motion.button
              aria-label={label}
              aria-pressed={tema === nilai}
              className="cn-theme-option"
              key={nilai}
              onClick={() => aturTema(nilai)}
              title={label}
              type="button"
              whileHover={{ scale: 1.06 }}
              whileTap={{ scale: 0.94 }}
            >
              {tema === nilai && (
                <motion.span
                  className="cn-theme-indicator"
                  layoutId={`theme-indicator-${idIndikator}`}
                  transition={{ type: "spring", stiffness: 480, damping: 34 }}
                />
              )}
              <Ikon aria-hidden="true" size={15} strokeWidth={2} />
            </motion.button>
          ))}
        </div>
      </div>
    </MotionConfig>
  );
}
