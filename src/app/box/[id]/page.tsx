import { Suspense } from "react";
import GiftBoxReader from "@/components/GiftBoxReader";

async function GiftBoxLoader({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <GiftBoxReader boxId={id} />;
}

export default function GiftBoxPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="bg-chalkboard-grain flex min-h-screen items-center justify-center p-6">
          <div className="cardstock px-6 py-4 font-display text-lg font-bold">
            Opening Gift Box...
          </div>
        </div>
      }
    >
      <GiftBoxLoader params={params} />
    </Suspense>
  );
}
