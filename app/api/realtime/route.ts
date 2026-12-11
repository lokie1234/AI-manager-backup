import { subscribeRealtime } from "@/lib/db/realtime";

export const dynamic = "force-dynamic";

// Server-sent events for broadcast invalidations. Messages carry no learner data;
// recipients refetch their authorized state through the regular APIs.
export async function GET(request: Request) {
  const topics = new Set(new URL(request.url).searchParams.getAll("topic").filter(topic => /^eiu:[\w:.-]{1,200}$/.test(topic)).slice(0, 10));
  if (!topics.size) return new Response("Missing topic.", { status: 400 });

  const encoder = new TextEncoder();
  let cleanup = () => {};
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (text: string) => { try { controller.enqueue(encoder.encode(text)); } catch { cleanup(); } };
      let unsubscribe: () => void;
      try {
        unsubscribe = await subscribeRealtime(topics, message => send(`data: ${JSON.stringify(message)}\n\n`));
      } catch {
        controller.error(new Error("Realtime unavailable."));
        return;
      }
      const heartbeat = setInterval(() => send(": ping\n\n"), 25_000);
      cleanup = () => {
        clearInterval(heartbeat);
        unsubscribe();
        request.signal.removeEventListener("abort", cleanup);
        try { controller.close(); } catch { /* already closed */ }
      };
      request.signal.addEventListener("abort", cleanup);
      send("retry: 5000\n: connected\n\n");
    },
    cancel() { cleanup(); },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      "X-Accel-Buffering": "no",
      Connection: "keep-alive",
    },
  });
}
