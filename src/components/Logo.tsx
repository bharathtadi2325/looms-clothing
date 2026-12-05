// Replace the files in public/brand to change the logo everywhere.
export function Logo({ variant = "wordmark", className = "" }: { variant?: "wordmark" | "mark" | "full"; className?: string }) {
  return <img src={`/brand/logo-${variant}.png`} alt="LOOMS" className={className} />;
}
