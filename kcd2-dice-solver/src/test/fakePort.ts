/** Worker stand-ins: jsdom has no module workers. */

import { solve } from "../core/solve.ts";
import type { SolverPort } from "../client/solverClient.ts";
import type { WorkerReply, WorkerRequest } from "../worker/solver.worker.ts";

type Listener = (event: Event) => void;

export interface FakePort extends SolverPort {
  readonly sent: WorkerRequest[];
  reply: (reply: WorkerReply) => void;
  crash: (type?: "error" | "messageerror") => void;
  readonly terminations: () => number;
  readonly listenerCount: () => number;
}

export function makePort(onPost?: (port: FakePort, message: WorkerRequest) => void): FakePort {
  const listeners = new Map<string, Set<Listener>>();
  const sent: WorkerRequest[] = [];
  let terminations = 0;
  const emit = (type: string, event: Event): void => {
    for (const listener of listeners.get(type) ?? []) {
      listener(event);
    }
  };
  const port: FakePort = {
    sent,
    postMessage: (message) => {
      sent.push(message);
      onPost?.(port, message);
    },
    addEventListener: (type: string, listener: Listener) => {
      listeners.set(type, (listeners.get(type) ?? new Set()).add(listener));
    },
    removeEventListener: (type: string, listener: Listener) => {
      listeners.get(type)?.delete(listener);
    },
    terminate: () => {
      terminations += 1;
    },
    reply: (reply) => {
      emit("message", new MessageEvent("message", { data: reply }));
    },
    crash: (type = "error") => {
      emit(type, new Event(type));
    },
    terminations: () => terminations,
    listenerCount: () => [...listeners.values()].reduce((sum, set) => sum + set.size, 0),
  };
  return port;
}

/** A port that runs the real solver in-process, replying synchronously. */
export function makeInlinePort(): FakePort {
  return makePort((port, { id, request }) => {
    try {
      port.reply({ id, ok: true, response: solve(request) });
    } catch (error) {
      port.reply({ id, ok: false, error: (error as Error).message });
    }
  });
}
