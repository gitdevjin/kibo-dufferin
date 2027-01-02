"use client";

import { useQuery } from "@tanstack/react-query";

export type Closure = {id:number;date:string;reason:string};

export async function calendarRequest<T>(url: string, init: RequestInit = {}): Promise<T> {
  const token = localStorage.getItem("token");
  if (!token) throw new Error("Sign in required.");
  const headers = new Headers(init.headers);
  headers.set("Authorization","Bearer " + token);
  const response = await fetch("/api/store-closures"+url,{...init,headers,cache:"no-store"});
  const body = await response.json();
  if (!response.ok) throw new Error(body.error ?? "Calendar unavailable.");
  return body;
}

export function useStoreClosures(start:string,end=start,enabled=true) {
  return useQuery({
    queryKey:["store-closures",start,end],
    queryFn:({signal}) => calendarRequest<Closure[]>("?"+new URLSearchParams({start,end}),{signal}),
    placeholderData:()=>undefined,
    enabled, retry:1, refetchOnWindowFocus:true,refetchInterval:60000,
  });
}
