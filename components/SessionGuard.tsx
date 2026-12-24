"use client";
import { useEffect } from "react";
import { supabase } from "../lib/supabase/client";
// Each account gets its own local database. Reload when the signed-in account changes.
export default function SessionGuard() {
  useEffect(() => {
    const { data } = supabase().auth.onAuthStateChange((_event, session) => {
      if (!session) return;
      const id = session.user.id, previous = localStorage.getItem("planner-uid");
      if (previous === id) return;
      localStorage.setItem("planner-uid", id);
      if (!localStorage.getItem("planner-owner")) localStorage.setItem("planner-owner", id); // first account keeps the data created before sign-in
      if (previous || localStorage.getItem("planner-owner") !== id) location.reload();
    });
    return () => data.subscription.unsubscribe();
  }, []);
  return null;
}
