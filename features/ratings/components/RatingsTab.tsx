"use client";

import { useState } from "react";
import { LoadingSpinner } from "@/components/shared/LoadingSpinner";
import { Modal } from "@/components/shared/Modal";
import { SearchInput } from "@/components/shared/SearchInput";
import { getErrorMessage } from "@/features/users/hooks/useCreateUser";
import { RatingDetails } from "@/features/ratings/components/RatingDetails";
import { scoreText, trendText, useCleanerRatings } from "@/features/ratings/hooks/useRatings";

/** Cleaner ratings, best first: every cleaner for management, their own sites' cleaners for supervisors. */
export function RatingsTab() {
  const { data, isLoading, error } = useCleanerRatings();
  const [search, setSearch] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);

  if (isLoading) return <div className="flex justify-center py-12"><LoadingSpinner /></div>;
  if (!data) return <p role="alert" className="text-sm text-error">{getErrorMessage(error)}</p>;

  const shown = data.ratings.filter((r) => r.name.toLowerCase().includes(search.trim().toLowerCase()));
  const open = data.ratings.find((r) => r.cleanerId === openId);
  return (
    <section className="flex flex-col gap-3 rounded-2xl bg-white p-4 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-2xl text-sm text-grey-600">
          Each cleaner&apos;s rating from their last 90 days, updated every night. Complaints count most. Select a cleaner to see how the
          rating is made up.
        </p>
        <SearchInput value={search} onChange={setSearch} placeholder="Search a cleaner…" className="w-full sm:w-64" />
      </div>
      {shown.length === 0 ? (
        <p className="py-8 text-center text-sm text-grey-500">No cleaners found.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="border-b border-grey-200 text-xs text-grey-500">
              <tr>
                <th className="px-2 py-2">Cleaner</th>
                <th className="px-2 py-2">Rating</th>
                {data.rules.map((r) => <th key={r.key} className="px-2 py-2 text-right">{r.label}</th>)}
              </tr>
            </thead>
            <tbody className="divide-y divide-grey-100">
              {shown.map((r) => (
                <tr key={r.cleanerId} className="hover:bg-grey-50">
                  <td className="px-2 py-2">
                    <button type="button" onClick={() => setOpenId(r.cleanerId)} className="font-medium text-primary hover:underline">{r.name}</button>
                  </td>
                  <td className="px-2 py-2">
                    <span className="font-semibold text-ink">{scoreText(r.score)}</span>
                    <span className="block text-xs text-grey-500">{trendText(r) ?? r.label}</span>
                  </td>
                  {data.rules.map((rule) => (
                    <td key={rule.key} className="px-2 py-2 text-right text-grey-700">{r.parts.find((p) => p.key === rule.key)?.score ?? "–"}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Modal open={!!open} onClose={() => setOpenId(null)} title={open?.name ?? ""} description="Rating as a cleaner">
        {open && <RatingDetails rating={open} rules={data.rules} />}
      </Modal>
    </section>
  );
}
