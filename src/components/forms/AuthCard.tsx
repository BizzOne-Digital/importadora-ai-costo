export function AuthCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="bg-soft px-3 py-12">
      <div className="mx-auto max-w-md rounded-2xl border border-line bg-white p-6 shadow-card sm:p-8">
        <h1 className="mb-6 text-center font-display text-2xl font-extrabold text-navy">{title}</h1>
        {children}
      </div>
    </div>
  );
}
