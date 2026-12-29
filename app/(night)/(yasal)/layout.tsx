import { NightFooter } from "@/components/yeni/night-footer";

export default function LegalLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <>
      <main className="mx-auto min-h-svh w-full max-w-3xl px-5 pb-20 pt-28 leading-relaxed text-white/80 [&_a]:underline [&_h1]:mb-8 [&_h1]:text-4xl [&_h1]:text-white [&_h2]:mb-2 [&_h2]:mt-8 [&_h2]:text-xl [&_h2]:text-white [&_li]:ml-5 [&_li]:list-disc [&_p]:mb-3">
        {children}
      </main>
      <NightFooter />
    </>
  );
}
