
"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

export default function SupabaseTestPage() {
  const [status, setStatus] = useState("Memeriksa koneksi...");

  useEffect(() => {
    async function checkConnection() {
      const { error } = await supabase
        .from("nihora_test")
        .select("*")
        .limit(1);

      if (error && error.code === "42P01") {
        setStatus("Koneksi berhasil! Tabel tes belum dibuat.");
      } else if (error) {
        setStatus("Koneksi terhubung, tetapi ada masalah: " + error.message);
      } else {
        setStatus("Koneksi Supabase berhasil!");
      }
    }

    checkConnection();
  }, []);

  return (
    <main className="min-h-screen flex flex-col items-center justify-center p-6">
      <h1 className="text-3xl font-bold">NIHORA</h1>
      <p className="mt-4">Tes Koneksi Supabase</p>
      <p className="mt-3 font-semibold">{status}</p>
    </main>
  );
}
