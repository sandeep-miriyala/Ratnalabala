"use client";

/* ప్రవేశించినవారికి మాత్రమే: ఆటల ప్రగతి, నా చదువు ఖాతాతో కలపడం (lib/progressSync). ఏమీ చూపదు. */

import { useEffect } from "react";
import { useUser } from "@/lib/useUser";
import { startProgressSync } from "@/lib/progressSync";

export default function ProgressSync() {
  const { user } = useUser();
  const signedIn = !!user;
  useEffect(() => (signedIn ? startProgressSync() : undefined), [signedIn]);
  return null;
}
