import type { Metadata } from "next";
import { DemoChakraClient } from "./DemoLoader";
import { PageHeader } from "@/components/ui/BackButton";

export const metadata: Metadata = { title: "Demo: Chakra UI" };

export default function DemoChakraPage() {
  return (
    <main id="content" className="mx-auto flex max-w-4xl flex-col gap-6 px-4 py-8">
      <PageHeader title="Chakra UI demonstration" description="Ready-to-use accessible components: a field with validation and a confirmation dialog." />
      <DemoChakraClient />
      <section className="grid gap-4 text-sm md:grid-cols-2">
        <div>
          <h2 className="font-semibold">Advantages</h2>
          <ul className="list-disc pl-5">
            <li>Accessible by default (Ark UI + Zag.js).</li>
            <li>Quick style props: <code>p=&#123;&#123; base: 4, md: 8 &#125;&#125;</code>.</li>
            <li>Tokens and semantic tokens for themes.</li>
          </ul>
        </div>
        <div>
          <h2 className="font-semibold">Limitations</h2>
          <ul className="list-disc pl-5">
            <li>Runtime styles (Emotion): more JavaScript.</li>
            <li>A smaller ecosystem than MUI.</li>
            <li>The v2 to v3 migration changed almost the entire API.</li>
          </ul>
        </div>
      </section>
    </main>
  );
}
