/**
 * @file combobox.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description One choice from a list, typed to filter without caring about accents. The list is fixed, or comes from `load` for server search; a newer search always wins over a slower older one.
 * @whererun [CLIENT]
 */

"use client";

import { useEffect, useState } from "react";
import {
  ComboBox as AriaComboBox,
  Button,
  Input,
  type Key,
  ListBox,
  ListBoxItem,
} from "react-aria-components";
import { BOX, type InputItem, type ShellProps } from "@/components/shared/inputs/input-item";
import { InputPopover } from "@/components/shared/inputs/input-popover";
import { ShellLabel } from "@/components/shared/inputs/shell-label";
import { ShellNote } from "@/components/shared/inputs/shell-note";
import { useShownError } from "@/components/shared/inputs/use-shown-error";
import { useDebouncedValue } from "@/components/shared/use-debounced-value";
import { useText } from "@/i18n/use-text";
import { foldContains } from "@/lib/command/fold";

/** Props for {@link Combobox}. Give `items`, or `load` for server search. */
export type ComboboxProps = ShellProps & {
  name: string;
  items?: InputItem[];
  load?: (query: string, signal: AbortSignal) => Promise<InputItem[]>;
  defaultValue?: string;
  value?: string | null;
  onChange?: (id: string | null) => void;
  placeholder?: string;
  isRequired?: boolean;
  "aria-describedby"?: string;
};

/**
 * Results from `load` for the debounced query. Each new query aborts the one before, and a
 * late answer to an aborted query is dropped.
 */
const useLoaded = (load: ComboboxProps["load"], query: string) => {
  const debounced = useDebouncedValue(query);
  const [state, setState] = useState<{ items: InputItem[]; loading: boolean }>({
    items: [],
    loading: false,
  });
  useEffect(() => {
    if (!load) return;
    const controller = new AbortController();
    setState((s) => ({ ...s, loading: true }));
    load(debounced, controller.signal).then(
      (items) => {
        if (!controller.signal.aborted) setState({ items, loading: false });
      },
      () => {
        if (!controller.signal.aborted) setState({ items: [], loading: false });
      },
    );
    return () => controller.abort();
  }, [load, debounced]);
  return state;
};

/**
 * A combobox inside the field shell. Submits the chosen item's id as `name`.
 * @param props See {@link ComboboxProps}.
 */
export const Combobox = ({
  name,
  label,
  hint,
  error,
  attempt,
  items,
  load,
  defaultValue,
  value,
  onChange,
  placeholder,
  isRequired,
  "aria-describedby": describedBy,
}: ComboboxProps) => {
  const text = useText();
  const { shown, edit } = useShownError(error, attempt);
  const [query, setQuery] = useState("");
  const loaded = useLoaded(load, query);
  const list = load ? loaded.items : (items ?? []);
  const controlled = value !== undefined ? { selectedKey: value } : {};

  return (
    <AriaComboBox
      name={name}
      formValue="key"
      className="flex flex-col gap-1"
      defaultItems={load ? undefined : list}
      items={load ? list : undefined}
      defaultFilter={load ? () => true : foldContains}
      defaultSelectedKey={defaultValue}
      {...controlled}
      onSelectionChange={(key: Key | null) => {
        edit();
        onChange?.(key === null ? null : String(key));
      }}
      onInputChange={setQuery}
      allowsEmptyCollection={Boolean(load)}
      isInvalid={Boolean(shown)}
      isRequired={isRequired}
      validationBehavior="aria"
      aria-describedby={describedBy}
    >
      <ShellLabel>{label}</ShellLabel>
      <div className="relative flex">
        <Input className={`${BOX} w-full pe-8`} placeholder={placeholder} />
        <Button
          aria-label={text("inputs.showOptions")}
          data-a11y-open=""
          className="text-muted-fg absolute inset-y-0 end-0 min-w-6 px-2"
        >
          ▾
        </Button>
      </div>
      <ShellNote hint={hint} shown={shown} />
      <InputPopover>
        <ListBox
          className="input-list"
          renderEmptyState={() => (
            <p className="text-muted-fg p-2 text-sm">
              {text(loaded.loading ? "inputs.loading" : "inputs.noResults")}
            </p>
          )}
        >
          {(item: InputItem) => (
            <ListBoxItem
              id={item.id}
              textValue={item.label}
              className="rounded-2 data-[focused]:bg-surface-2 cursor-default px-2 py-1 forced-colors:data-[focused]:outline"
            >
              {item.label}
              {item.description ? (
                <span className="text-muted-fg block text-sm">{item.description}</span>
              ) : null}
            </ListBoxItem>
          )}
        </ListBox>
      </InputPopover>
    </AriaComboBox>
  );
};
