import { VirtualSessionClient } from "@/components/virtual/session-client";
export default async function MixPage({ params }: { params: Promise<{ sessionId: string }> }) {
  return <VirtualSessionClient id={(await params).sessionId} />;
}
