"use client";
import { Button } from "@/components/ui/button";
import type { useStoreClosures } from "@/hooks/queries/use-store-closures";

export default function StoreDayStatus({
  calendar,
}: {
  calendar: ReturnType<typeof useStoreClosures>;
}) {
  const entry = calendar.data?.[0];
  return (
    <section className="my-4 rounded-xl border p-5 text-center">
      {calendar.isError ? (
        <Button onClick={() => calendar.refetch()}>
          Calendar unavailable · Retry
        </Button>
      ) : entry ? (
        <>
          <h2 className="font-semibold">Store closed · {entry.date}</h2>
          <p className="break-words">{entry.reason}</p>
        </>
      ) : (
        "Checking store calendar…"
      )}
    </section>
  );
}
