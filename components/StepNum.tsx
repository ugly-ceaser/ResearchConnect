// Numbered section marker for sticker-style forms (Contact Us, Express
// interest), the same shape as the study wizard's step dots. Filled purple
// once that part is done.
export function StepNum({ n, on = true }: { n: number; on?: boolean }) {
  return (
    <span aria-hidden className={`grid h-8 w-8 flex-none place-items-center rounded-full border-2 border-ink text-[14px] font-black transition-colors ${on ? 'bg-btn text-cream' : 'bg-white'}`}>{n}</span>
  );
}
