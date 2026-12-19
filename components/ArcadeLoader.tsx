import BrandMark from "@/components/BrandMark";
import styles from "./ArcadeLoader.module.css";

type ArcadeLoaderMode = "document" | "route" | "inline";

interface ArcadeLoaderProps {
  label?: string;
  mode?: ArcadeLoaderMode;
}

export default function ArcadeLoader({ label, mode = "document" }: ArcadeLoaderProps) {
  const statusLabel = label ?? (mode === "document" ? "Loading interface..." : "Memuat konten");
  const className = mode === "inline"
    ? styles.inlineContainer
    : `${styles.overlay} ${mode === "route" ? styles.routeVisible : styles.documentOverlay}`;

  return (
    <div
      className={className}
      id={mode === "document" ? "arcade-loader" : undefined}
      aria-label={statusLabel}
      aria-live="polite"
      role="status"
    >
      <div className={styles.panel}>
        <span className={styles.eyebrow}>
          <span className={styles.statusDot} />
          CN EDU <i>LOADING SYSTEM</i>
        </span>
        <div className={styles.brandMark} aria-hidden="true">
          <BrandMark className={styles.brandGlyph} />
        </div>
        <strong className={styles.status}>
          <span className={styles.loadingLabel}>{statusLabel}</span>
          <span className={styles.readyLabel}>Ready!</span>
        </strong>
        <span className={styles.subtitle}>
          <span className={styles.loadingSubtitle}>
            {mode === "document" ? "Preparing your learning space" : "Please wait while this loads"}
          </span>
          <span className={styles.slowSubtitle}>Slow connection detected · loading may take longer</span>
          <span className={styles.readySubtitle}>Page resources finished loading</span>
        </span>
        <div className={styles.track} aria-hidden="true">
          <span className={styles.fill} />
        </div>
        <div className={styles.meta} aria-hidden="true">
          <span>CN EDU / STARTUP</span>
          <span>PAGE LOAD <i /></span>
        </div>
      </div>
    </div>
  );
}
