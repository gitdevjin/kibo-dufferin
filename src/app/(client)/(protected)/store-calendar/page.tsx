"use client";

import { usePermissions } from "@/hooks/use-permissions";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { shift, torontoToday, validDate } from "@/lib/statistics-overview";
import { calendarRequest, useStoreClosures } from "@/hooks/queries/use-store-closures";

export default function StoreCalendarPage() {
  const client = useQueryClient();
  const today = torontoToday();
  const [date,setDate] = useState(today);
  const [reason,setReason] = useState("");
  const { canManageClosures } = usePermissions();
  const [busy,setBusy] = useState(false);
  const [message,setMessage] = useState("");
  const first = date.slice(0,7) + "-01";
  const next = shift(first,32).slice(0,7) + "-01";
  const last = shift(next,-1);
  const calendar = useStoreClosures(first,last);
  const closed = calendar.data?.find(c => c.date === date);
  function select(day:string) {
    if (!validDate(day) || busy || day > "9999-11-30") return;
    setDate(day); setMessage(""); setReason(""); 
  }
  async function save() {
    if (busy || !calendar.isSuccess || calendar.isFetching || !canManageClosures) return;
    if (!window.confirm((closed ? "Reopen the store on " : "Mark the store closed on ") + date + "?")) return;
    setBusy(true); setMessage("");
    try {
      await calendarRequest("",{
        method:closed ? "DELETE" : "POST",
        headers:{"Content-Type":"application/json"},
        body:JSON.stringify({date,id:closed?.id,reason}),
      });
      setReason("");
      setMessage(closed ? "Store reopened." : "Closure recorded.");
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Unable to save.");
    } finally {
      
      await Promise.all(["store-closures","statistics-overview"].map(key =>
        client.invalidateQueries({queryKey:[key]})));
      setBusy(false);
    }
  }
  return <div className="mx-auto w-full max-w-2xl space-y-4 p-3">
    <h1 className="text-2xl font-bold">Store calendar</h1>
    <div className="flex items-center justify-between gap-1">
      <Button variant="outline" size="icon" aria-label="Previous month" onClick={()=>select(shift(first,-1))}><ChevronLeft/></Button>
      <h2 className="font-semibold">{new Date(first).toLocaleDateString("en-CA",{month:"long",year:"numeric",timeZone:"UTC"})}</h2>
      <Button size="sm" variant="outline" onClick={()=>select(today)}>Today</Button>
      <Button variant="outline" size="icon" aria-label="Next month" onClick={()=>select(next)}><ChevronRight/></Button>
    </div>
    <div className="grid grid-cols-7 gap-1 text-center text-sm">
      {["Mon","Tue","Wed","Thu","Fri","Sat","Sun"].map(name=><span key={name} className="text-muted-foreground">{name}</span>)}
      {Array.from({length:Number(last.slice(-2))},(_,i)=>{
        const day=shift(first,i);
        const entry=calendar.data?.find(c=>c.date===day);
        return <button key={day} type="button" disabled={busy} aria-pressed={date===day}
          aria-label={day+(entry ? " Closed "+entry.reason : "")} onClick={()=>select(day)}
          style={i===0?{gridColumnStart:(new Date(first).getUTCDay()+6)%7+1}:undefined}
          className={"cursor-pointer rounded-md border py-3 aria-pressed:ring-2 aria-pressed:ring-primary "+
          (entry?"bg-amber-100 text-amber-950":day===today?"bg-muted font-bold":"hover:bg-muted")}>
          {i+1}{entry && <span aria-hidden> ×</span>}
        </button>;
      })}
    </div>
    <p className="text-muted-foreground text-xs">× Closed · Toronto dates · Only managers can change the schedule.</p>
    <label className="flex items-center justify-between gap-2">Selected date
      <input className="bg-background rounded-md border p-2" type="date" value={date} disabled={busy} onChange={e=>select(e.target.value)}/>
    </label>
    {calendar.isError ? <Button onClick={()=>calendar.refetch()}>Calendar unavailable · Retry</Button> :
      calendar.isPending ? <p>Checking closures…</p> :
      <form className="space-y-3 rounded-xl border p-4" onSubmit={e=>{e.preventDefault();void save();}}>
        <h2 className="break-words font-semibold">{closed ? "Closed · "+(closed.reason || "No reason provided") : "Open"}</h2>
        {canManageClosures && !closed && <label className="block text-sm">Reason (optional, visible to staff)
          <input className="bg-background mt-1 w-full rounded-md border p-2" disabled={busy} value={reason} maxLength={120} onChange={e=>setReason(e.target.value)} placeholder="Christmas Day"/>
        </label>}
        {canManageClosures ? (
          <Button type="submit" disabled={busy || calendar.isFetching}>
            {busy ? "Saving…" : closed ? "Reopen store" : "Mark closed"}
          </Button>
        ) : <p className="text-muted-foreground text-sm">Read only · Managers can change the schedule.</p>}
      </form>}
    <p role="status">{message}</p>
  </div>;
}
