'use client';

// "Show applications for" dropdown (Log 2: a study dropdown above the list).
// Choosing a study submits straight away; the button is there for keyboard
// users who prefer to confirm, and for when JavaScript has not loaded yet.
export function StudyPicker({ studies, study, tab }: { studies: { id: string; title: string }[]; study: string; tab: string }) {
  return (
    <form method="get" action="/researcher/applications" className="pop-form flex w-full items-end gap-2 sm:w-auto">
      {tab !== 'All' && <input suppressHydrationWarning type="hidden" name="tab" value={tab} />}
      <div className="min-w-0 flex-1 sm:w-[340px] sm:flex-none">
        <label htmlFor="study-pick" className="mb-1.5 block text-[15px] font-bold">Show applications for</label>
        <select suppressHydrationWarning id="study-pick" name="study" defaultValue={study}
          onChange={(e) => e.currentTarget.form?.requestSubmit()} className="!min-h-[48px] !text-[17px]">
          <option value="all">All studies</option>
          {studies.map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}
        </select>
      </div>
      <button suppressHydrationWarning className="btn o sm pop !min-h-[48px]">Show</button>
    </form>
  );
}
