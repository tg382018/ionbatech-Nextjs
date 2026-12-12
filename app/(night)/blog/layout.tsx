import { NightFooter } from "@/components/yeni/night-footer";

export default function BlogLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <>
      <main className="min-h-svh pt-24 sm:pt-28">{children}</main>
      <NightFooter />
    </>
  );
}
