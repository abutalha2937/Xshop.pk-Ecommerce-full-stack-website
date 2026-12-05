"use client";

export default function AdminError({ error, reset }: { error: Error; reset: () => void }) {
  const forbidden = error.message.startsWith("Forbidden:");
  return (
    <div className="min-h-[50vh] flex items-center justify-center">
      <div className={`rounded-3xl border p-8 text-center max-w-md ${forbidden ? "bg-amber-50 border-amber-200" : "bg-red-50 border-red-200"}`}>
        <h1 className="font-display font-extrabold text-xl">{forbidden ? "Access Restricted" : "Something went wrong"}</h1>
        <p className="text-sm text-gray-600 mt-2">
          {forbidden ? "Your role doesn't have permission to view this section. Ask a Super Admin for access." : error.message}
        </p>
        {!forbidden && (
          <button onClick={reset} className="mt-4 px-5 py-2.5 bg-brand-graphite text-white text-xs font-extrabold rounded-xl">Try again</button>
        )}
      </div>
    </div>
  );
}
