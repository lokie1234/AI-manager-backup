"use client";

// Browser side of /api/realtime with the channel API the slides already use:
// client.channel(topic).on("broadcast", { event }, handler).subscribe().
type BroadcastMessage = { type: "broadcast"; event: string; payload: Record<string, unknown> };
type Handler = (message: BroadcastMessage) => void;
type Status = "SUBSCRIBED" | "CHANNEL_ERROR" | "CLOSED";

export class RealtimeChannel {
  private handlers: { event: string; handler: Handler }[] = [];
  private source: EventSource | null = null;

  constructor(readonly topic: string) {}

  on(type: "broadcast", filter: { event: string }, handler: Handler) {
    void type;
    this.handlers.push({ event: filter.event, handler });
    return this;
  }

  subscribe(onStatus?: (status: Status) => void) {
    if (this.source || typeof EventSource === "undefined") return this;
    const source = new EventSource(`/api/realtime?topic=${encodeURIComponent(this.topic)}`);
    this.source = source;
    source.onopen = () => onStatus?.("SUBSCRIBED");
    source.onerror = () => onStatus?.("CHANNEL_ERROR");
    source.onmessage = event => {
      let message: { topic: string; event: string; payload: Record<string, unknown> };
      try { message = JSON.parse(event.data); } catch { return; }
      if (message.topic !== this.topic) return;
      for (const item of this.handlers) {
        if (item.event === message.event) item.handler({ type: "broadcast", event: message.event, payload: message.payload ?? {} });
      }
    };
    return this;
  }

  close() {
    this.source?.close();
    this.source = null;
  }
}

const client = {
  channel: (topic: string) => new RealtimeChannel(topic),
  removeChannel: async (channel: RealtimeChannel) => { channel.close(); return "ok" as const; },
};

export function getRealtimeClient() {
  return typeof window === "undefined" ? null : client;
}
