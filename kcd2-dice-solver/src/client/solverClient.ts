/**
 * Drives the solver worker. Requests carry an incrementing id and any reply
 * whose id is not the latest is dropped, so a slow solve for an inventory you
 * have since changed never overwrites the one on screen.
 */

import type { SolveRequest, SolveResponse } from "../core/solve.ts";
import type { WorkerReply, WorkerRequest } from "../worker/solver.worker.ts";

export interface SolverState {
  readonly result: SolveResponse | null;
  readonly error: string | null;
  readonly solving: boolean;
}

/** The worker, or a fake in tests. */
export interface SolverPort {
  postMessage: (message: WorkerRequest) => void;
  addEventListener: (type: string, listener: (event: Event) => void) => void;
  removeEventListener: (type: string, listener: (event: Event) => void) => void;
  terminate?: () => void;
}

export const CRASHED = "The solver stopped unexpectedly. Change your dice to try again.";

const CRASH_EVENTS = ["error", "messageerror"] as const;

export function createSolverWorker(): SolverPort {
  return new Worker(new URL("../worker/solver.worker.ts", import.meta.url), { type: "module" });
}

interface Answer {
  readonly request: SolveRequest;
  readonly result: SolveResponse | null;
  readonly error: string | null;
}

export class SolverClient {
  readonly #onState: (state: SolverState) => void;
  readonly #createPort: () => SolverPort;
  #port: SolverPort | null = null;
  #latestId = 0;
  #current: SolveRequest | null = null;
  #answer: Answer | null = null;

  constructor(onState: (state: SolverState) => void, createPort: () => SolverPort = createSolverWorker) {
    this.#onState = onState;
    this.#createPort = createPort;
  }

  request(request: SolveRequest | null): void {
    // Bumped even with nothing to ask, so a reply already on its way is dropped.
    this.#latestId += 1;
    this.#current = request;
    if (request === null) {
      this.#onState({ result: null, error: null, solving: false });
      return;
    }
    const port = this.#ensurePort();
    if (port === null) {
      this.#settle({ request, result: null, error: CRASHED });
      return;
    }
    // Before posting, so a port that replies synchronously is not overwritten.
    // The previous answer stays while the next is computed: the panel dims, not blanks.
    this.#onState({ result: this.#answer?.result ?? null, error: null, solving: true });
    port.postMessage({ id: this.#latestId, request });
  }

  dispose(): void {
    this.#teardown();
  }

  readonly #onMessage = (event: Event): void => {
    const reply = (event as MessageEvent<WorkerReply>).data;
    const asked = this.#current;
    if (reply.id !== this.#latestId || asked === null) {
      return;
    }
    this.#settle(
      reply.ok
        ? { request: asked, result: reply.response, error: null }
        : { request: asked, result: null, error: reply.error },
    );
  };

  /** A crashed worker is replaced on the next request; never re-sent, or a crash that recurs for this input would loop. */
  readonly #onCrash = (): void => {
    this.#teardown();
    const asked = this.#current;
    if (asked !== null) {
      this.#settle({ request: asked, result: null, error: CRASHED });
    }
  };

  #settle(answer: Answer): void {
    this.#answer = answer;
    this.#onState({ result: answer.result, error: answer.error, solving: false });
  }

  #ensurePort(): SolverPort | null {
    if (this.#port !== null) {
      return this.#port;
    }
    try {
      const port = this.#createPort();
      port.addEventListener("message", this.#onMessage);
      for (const type of CRASH_EVENTS) {
        port.addEventListener(type, this.#onCrash);
      }
      this.#port = port;
      return port;
    } catch {
      return null;
    }
  }

  #teardown(): void {
    const port = this.#port;
    if (port === null) {
      return;
    }
    this.#port = null;
    port.removeEventListener("message", this.#onMessage);
    for (const type of CRASH_EVENTS) {
      port.removeEventListener(type, this.#onCrash);
    }
    port.terminate?.();
  }
}
