"use client";

export default function PageError() {
  return (
    <main role="alert" className="min-h-screen bg-[#FFF9E7] text-black flex flex-col items-center justify-center gap-4 p-6 text-center">
      <h1 className="font-display text-4xl">TEMPORARILY UNAVAILABLE</h1>
      <p>We couldn&apos;t load the latest information. Please try again.</p>
      <button className="font-display bg-[#D51519] text-[#FFF9E7] px-5 py-3 rounded-xl" onClick={() => window.location.reload()}>
        TRY AGAIN
      </button>
    </main>
  );
}
