import { afterEach, describe, expect, it, vi } from "vitest";
import type { SolveRequest, SolveResponse } from "../core/solve.ts";
import { makePort } from "../test/fakePort.ts";
import type { FakePort } from "../test/fakePort.ts";
import { CRASHED, SolverClient, createSolverWorker } from "./solverClient.ts";
import type { SolverState } from "./solverClient.ts";

const request: SolveRequest = { diceCounts: { ordinary: 6 }, badgeIds: [] };
const other: SolveRequest = { diceCounts: { ordinary: 7 }, badgeIds: [] };
const response = { dice: [], inventorySize: 6 } as unknown as SolveResponse;

function harness(ports: FakePort[] = []): { client: SolverClient; states: SolverState[]; ports: FakePort[] } {
  const states: SolverState[] = [];
  const client = new SolverClient((state) => states.push(state), () => {
    const port = makePort();
    ports.push(port);
    return port;
  });
  return { client, states, ports };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("SolverClient", () => {
  it("does not start a worker until there is something to solve", () => {
    const { client, states, ports } = harness();
    client.request(null);
    expect(ports).toHaveLength(0);
    expect(states.at(-1)).toEqual({ result: null, error: null, solving: false });
  });

  it("sends the request and reports solving, then the result", () => {
    const { client, states, ports } = harness();
    client.request(request);
    expect(ports[0].sent).toEqual([{ id: 1, request }]);
    expect(states.at(-1)).toEqual({ result: null, error: null, solving: true });
    ports[0].reply({ id: 1, ok: true, response });
    expect(states.at(-1)).toEqual({ result: response, error: null, solving: false });
  });

  it("reports a failure", () => {
    const { client, states, ports } = harness();
    client.request(request);
    ports[0].reply({ id: 1, ok: false, error: "too few dice" });
    expect(states.at(-1)).toEqual({ result: null, error: "too few dice", solving: false });
  });

  it("ignores a reply to a question it is no longer asking", () => {
    const { client, states, ports } = harness();
    client.request(request);
    client.request(other);
    const before = states.length;
    ports[0].reply({ id: 1, ok: true, response });
    expect(states).toHaveLength(before);
    ports[0].reply({ id: 2, ok: true, response });
    expect(states.at(-1)?.solving).toBe(false);
  });

  it("drops an in-flight reply once there is nothing to solve", () => {
    const { client, states, ports } = harness();
    client.request(request);
    client.request(null);
    ports[0].reply({ id: 1, ok: true, response });
    expect(states.at(-1)).toEqual({ result: null, error: null, solving: false });
  });

  it("keeps the previous answer on screen while the next is computed, without its error", () => {
    const { client, states, ports } = harness();
    client.request(request);
    ports[0].reply({ id: 1, ok: true, response });
    client.request(other);
    expect(states.at(-1)).toEqual({ result: response, error: null, solving: true });
    ports[0].reply({ id: 2, ok: false, error: "boom" });
    client.request(request);
    expect(states.at(-1)).toEqual({ result: null, error: null, solving: true });
  });

  it.each(["error", "messageerror"] as const)("surfaces a worker %s instead of spinning forever", (type) => {
    const { client, states, ports } = harness();
    client.request(request);
    ports[0].crash(type);
    expect(states.at(-1)).toEqual({ result: null, error: CRASHED, solving: false });
    expect(ports[0].terminations()).toBe(1);
    expect(ports[0].listenerCount()).toBe(0);
  });

  it("starts a fresh worker on the next request after a crash, without resending", () => {
    const { client, states, ports } = harness();
    client.request(request);
    ports[0].crash();
    expect(ports).toHaveLength(1);
    client.request(other);
    expect(ports).toHaveLength(2);
    expect(ports[1].sent).toEqual([{ id: 2, request: other }]);
    ports[1].reply({ id: 2, ok: true, response });
    expect(states.at(-1)).toEqual({ result: response, error: null, solving: false });
  });

  it("stays quiet when a crash arrives with nothing asked", () => {
    const { client, states, ports } = harness();
    client.request(request);
    client.request(null);
    const before = states.length;
    ports[0].crash();
    expect(states).toHaveLength(before);
  });

  it("reports a worker that cannot even be built", () => {
    const states: SolverState[] = [];
    const client = new SolverClient((state) => states.push(state), () => {
      throw new Error("no workers here");
    });
    client.request(request);
    expect(states.at(-1)).toEqual({ result: null, error: CRASHED, solving: false });
  });

  it("terminates the worker on dispose and copes with one that cannot be", () => {
    const { client, ports } = harness();
    client.request(request);
    client.dispose();
    expect(ports[0].terminations()).toBe(1);
    client.dispose();
    const bare = makePort();
    const second = new SolverClient(() => undefined, () => ({
      postMessage: bare.postMessage,
      addEventListener: bare.addEventListener,
      removeEventListener: bare.removeEventListener,
    }));
    second.request(request);
    expect(() => {
      second.dispose();
    }).not.toThrow();
  });
});

describe("createSolverWorker", () => {
  it("builds a module worker pointing at the solver", () => {
    const constructed: { url: string; options: unknown }[] = [];
    class FakeWorker {
      postMessage = vi.fn();
      constructor(url: URL, options: unknown) {
        constructed.push({ url: url.href, options });
      }
    }
    vi.stubGlobal("Worker", FakeWorker);
    createSolverWorker();
    expect(constructed[0].url).toMatch(/solver\.worker/);
    expect(constructed[0].options).toEqual({ type: "module" });
  });

  it("is the default port factory", () => {
    const created: unknown[] = [];
    vi.stubGlobal(
      "Worker",
      class {
        addEventListener = vi.fn();
        postMessage = vi.fn();
        constructor() {
          created.push(this);
        }
      },
    );
    new SolverClient(() => undefined).request(request);
    expect(created).toHaveLength(1);
  });
});
