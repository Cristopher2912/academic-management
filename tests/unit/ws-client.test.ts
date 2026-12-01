import { afterEach, expect, it, vi } from "vitest";
import { connectNotifications, type ConnectionState } from "@/lib/ws-client";

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it("keeps polling enabled through failed reconnects until the socket opens", async () => {
  vi.useFakeTimers();
  const fetchToken = vi.fn().mockRejectedValue(new Error("Server unavailable"));
  vi.stubGlobal("fetch", fetchToken);
  const sockets: Socket[] = [];
  class Socket {
    onopen?: () => void;
    onclose?: () => void;
    onmessage?: (event: { data: string }) => void;
    close = vi.fn();
    constructor(public url: string) {
      sockets.push(this);
    }
  }
  vi.stubGlobal("WebSocket", Socket);
  const states: ConnectionState[] = [];
  const stop = connectNotifications(vi.fn(), (state) => states.push(state));
  try {
    await vi.advanceTimersByTimeAsync(0);
    for (const delay of [1000, 2000, 4000, 8000]) {
      await vi.advanceTimersByTimeAsync(delay);
    }
    expect(states.at(-1)).toBe("offline");
    const offlineIndex = states.length - 1;

    // Continue beyond the failure threshold and the maximum retry delay.
    await vi.advanceTimersByTimeAsync(16_000);
    await vi.advanceTimersByTimeAsync(30_000);
    expect(fetchToken).toHaveBeenCalledTimes(7);
    expect(states.slice(offlineIndex).every((state) => state === "offline")).toBe(true);

    fetchToken.mockResolvedValue({
      ok: true,
      json: async () => ({ token: "signed-token", url: "ws://localhost:8080" }),
    });
    await vi.advanceTimersByTimeAsync(30_000);
    expect(sockets).toHaveLength(1);
    expect(sockets[0].url).toBe("ws://localhost:8080?token=signed-token");
    expect(states.at(-1)).toBe("offline");

    sockets[0].onopen?.();
    expect(states.at(-1)).toBe("connected");
    sockets[0].onclose?.();
    await vi.advanceTimersByTimeAsync(1000);
    expect(sockets).toHaveLength(2);
    expect(states.at(-1)).toBe("reconnecting");
  } finally {
    stop();
  }
  const attemptsAtCleanup = fetchToken.mock.calls.length;
  await vi.advanceTimersByTimeAsync(60_000);
  expect(fetchToken).toHaveBeenCalledTimes(attemptsAtCleanup);
});
