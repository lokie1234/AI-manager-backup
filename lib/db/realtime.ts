import "server-only";
import { EventEmitter } from "node:events";
import pg from "pg";
import { getPool } from "./server";

// Broadcast invalidations travel through PostgreSQL NOTIFY so database triggers
// (realtime.send in db/bootstrap.sql) and API routes share one channel.
// /api/realtime relays them to browsers as server-sent events.
export type RealtimeMessage = { topic: string; event: string; payload: Record<string, unknown> };

const CHANNEL = "eiu_realtime";
type Globals = { eiuRealtime?: { emitter: EventEmitter; listening?: Promise<void> } };
const globals = globalThis as Globals;
const state = globals.eiuRealtime ??= { emitter: new EventEmitter().setMaxListeners(0) };

export async function publishRealtime(topic: string, event: string, payload: Record<string, unknown> = {}) {
  await getPool().query("select pg_notify($1, $2)", [CHANNEL, JSON.stringify({ topic, event, payload })]);
}

function listen() {
  state.listening ??= (async () => {
    const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
    const restart = () => {
      state.listening = undefined;
      client.removeAllListeners();
      void client.end().catch(() => undefined);
      if (state.emitter.listenerCount("message")) setTimeout(() => void listen()?.catch(() => undefined), 2_000);
    };
    client.on("error", restart);
    client.on("end", restart);
    client.on("notification", notification => {
      try { state.emitter.emit("message", JSON.parse(notification.payload ?? "") as RealtimeMessage); }
      catch { /* ignore malformed notifications */ }
    });
    try {
      await client.connect();
      await client.query(`listen ${CHANNEL}`);
    } catch (error) {
      restart();
      throw error;
    }
  })();
  return state.listening;
}

export async function subscribeRealtime(topics: Set<string>, onMessage: (message: RealtimeMessage) => void) {
  const handler = (message: RealtimeMessage) => { if (topics.has(message.topic)) onMessage(message); };
  state.emitter.on("message", handler);
  try { await listen(); }
  catch (error) { state.emitter.off("message", handler); throw error; }
  return () => { state.emitter.off("message", handler); };
}
