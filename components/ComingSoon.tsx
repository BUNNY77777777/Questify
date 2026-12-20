interface ComingSoonProps {
  title: string;
  description: string;
}

export default function ComingSoon({ title, description }: ComingSoonProps) {
  return (
    <div className="mx-auto w-full max-w-5xl px-6 py-10">
      <section className="rounded-md border border-[#2A2A2A] bg-[#161616] p-8">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#8F2432]">
          Coming Soon
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-[#F4F4F5]">
          {title}
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#A1A1AA]">
          {description}
        </p>
      </section>
    </div>
  );
}
