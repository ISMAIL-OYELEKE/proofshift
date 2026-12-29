import { ButtonLink, Logo } from "@/components/ui";

export default function NotFound() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4 px-4 py-20 text-center">
      <Logo />
      <h1 className="font-display text-4xl font-bold">We couldn&apos;t find that page</h1>
      <p className="text-slate-600">The link may be wrong, or the proof may have been unpublished.</p>
      <ButtonLink href="/" variant="dark">Go home</ButtonLink>
    </main>
  );
}
