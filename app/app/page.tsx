import { Suspense } from "react";
import { Workspace } from "@/components/Workspace";

export const metadata = { title: "SignalCheck · Workspace" };

export default function AppPage() {
  return (
    <Suspense>
      <Workspace />
    </Suspense>
  );
}
