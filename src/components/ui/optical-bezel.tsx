export function OpticalBezel() {
  return (
    <div 
      className="fixed inset-4 rounded-[2.5rem] pointer-events-none z-[10000]"
      style={{
        boxShadow: "0 0 0 100vmax var(--color-cream)", // The inverse shadow creating the bezel
      }}
      aria-hidden="true"
    />
  );
}
