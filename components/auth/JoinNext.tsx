'use client';
import { useSearchParams } from 'next/navigation';
import { joinTarget } from '@/lib/role';

// Login after a landing page "Join" button (/login?next=/participant/apply/<id>):
// says why they're here and carries the study through the form, so signIn
// can take participants straight to that study's Express interest page.
export function JoinNext() {
  const next = joinTarget(useSearchParams().get('next'));
  if (!next) return null;
  return (
    <>
      <input type="hidden" name="next" value={next} />
      <p role="note" className="mb-6 flex items-start gap-3 rounded-[20px] border-2 border-ink bg-cream p-4 text-[17px] leading-snug shadow-[4px_4px_0_#272331]">
        <span aria-hidden className="grid h-8 w-8 flex-none place-items-center rounded-full border-2 border-ink bg-btn text-[15px] font-black text-cream">→</span>
        <span><strong className="block font-black">Log in to join that study</strong>We’ll take you straight to it, ready to express interest.</span>
      </p>
    </>
  );
}
