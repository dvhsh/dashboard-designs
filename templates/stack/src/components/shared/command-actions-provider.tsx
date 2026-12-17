/**
 * @file command-actions-provider.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Page actions for the command palette. A component calls useCommandAction while it
 *   is mounted; the palette lists every registered action, and an action with a shortcut id also
 *   runs from that shortcut. Server pages add actions by rendering a small client child.
 * @whererun [CLIENT]
 */

"use client";

import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useShortcut } from "@/components/shared/use-shortcut";

/** One action. `shortcut` is a SHORTCUTS id. */
export type CommandAction = { id: string; label: string; run: () => void; shortcut?: string };

type Registry = {
  actions: CommandAction[];
  /** The registration that wins for each id (the last one); only it binds the shortcut. */
  winners: Set<symbol>;
  add: (key: symbol, action: CommandAction) => void;
  remove: (key: symbol) => void;
};

const Context = createContext<Registry | null>(null);

/**
 * Holds the actions registered by mounted components. Wrap the app once, inside QueryProvider.
 * @param props.children The app.
 */
export const CommandActionsProvider = ({ children }: { children: ReactNode }) => {
  const entries = useRef(new Map<symbol, CommandAction>());
  const [version, setVersion] = useState(0);
  const add = useCallback((key: symbol, action: CommandAction) => {
    entries.current.set(key, action);
    setVersion((v) => v + 1);
  }, []);
  const remove = useCallback((key: symbol) => {
    entries.current.delete(key);
    setVersion((v) => v + 1);
  }, []);
  // biome-ignore lint/correctness/useExhaustiveDependencies: version marks a change to the ref's map.
  const actions = useMemo(() => {
    // The last registration of an id wins, kept at the first one's place.
    const byId = new Map<string, [symbol, CommandAction]>();
    for (const entry of entries.current) byId.set(entry[1].id, entry);
    return [...byId.values()];
  }, [version]);
  const value = useMemo(
    () => ({
      actions: actions.map(([, action]) => action),
      winners: new Set(actions.map(([key]) => key)),
      add,
      remove,
    }),
    [actions, add, remove],
  );
  return <Context.Provider value={value}>{children}</Context.Provider>;
};

/** Every registered action, for the palette. */
export const useCommandActions = (): CommandAction[] => useContext(Context)?.actions ?? [];

/**
 * Registers a palette action while the calling component is mounted.
 * @param action The action; `run` may change on every render, the latest one runs.
 */
export const useCommandAction = (action: CommandAction): void => {
  const registry = useContext(Context);
  if (!registry) throw new Error("useCommandAction needs a CommandActionsProvider");
  const runRef = useRef(action.run);
  useEffect(() => {
    runRef.current = action.run;
  });
  const run = useCallback(() => runRef.current(), []);
  const key = useRef(Symbol("command-action")).current;
  const { add, remove, winners } = registry;
  const { id, label, shortcut } = action;

  useEffect(() => {
    add(key, { id, label, shortcut, run });
    return () => remove(key);
  }, [add, remove, key, id, label, shortcut, run]);

  // Two registrations of one id would otherwise both answer the key; only the winner binds it.
  useShortcut(winners.has(key) ? shortcut : undefined, run);
};
