"use client";

import dynamic from "next/dynamic";

const TeluguOcrPage = dynamic(
  () => import("@/app/components/TeluguocrPage"),
  { ssr: false }
);

export default function UploadPage() {
  return (
    <>
      <main className="rb-container rb-lipi">
        <TeluguOcrPage />
      </main>

 
    </>
  );
}
