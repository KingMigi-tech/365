import Link from "next/link";
import { WorldClient } from "@/components/world/WorldClient";

export default function WorldRecordsPage() {
  return <>
    <Link href="/world" className="mb-5 inline-block text-[var(--teal)] underline">Back to the story</Link>
    <WorldClient />
  </>;
}
