export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-8 px-5 py-10">
      <div className="text-center">
        <p className="text-2xl font-bold">Reply Pocket</p>
        <p className="text-ink-sub mt-2 text-sm">
          丁寧さはそのままに、返信をもっと手軽に。
        </p>
      </div>
      <div className="bg-card rounded-2xl p-6 shadow-sm">{children}</div>
    </main>
  );
}
