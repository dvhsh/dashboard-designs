/**
 * @file multi-select.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Several choices from a list: type to filter, chosen items show as removable chips under the box (outside the combobox, so their keys never clash with its list), Backspace in the empty box removes the last one, and `max` caps the count.
 * @whererun [CLIENT]
 */

"use client";

import { useState } from "react";
import {
  ComboBox as AriaComboBox,
  Button,
  Input,
  type Key,
  ListBox,
  ListBoxItem,
  Tag,
  TagGroup,
  TagList,
} from "react-aria-components";
import { BOX, type InputItem, type ShellProps } from "@/components/shared/inputs/input-item";
import { InputPopover } from "@/components/shared/inputs/input-popover";
import { ShellLabel } from "@/components/shared/inputs/shell-label";
import { ShellNote } from "@/components/shared/inputs/shell-note";
import { useShownError } from "@/components/shared/inputs/use-shown-error";
import { Input as HiddenInput } from "@/components/ui/input";
import { useText } from "@/i18n/use-text";
import { foldContains } from "@/lib/command/fold";
import { announce } from "@/lib/feedback/announce";

/** Props for {@link MultiSelect}. */
export type MultiSelectProps = ShellProps & {
  name: string;
  items: InputItem[];
  defaultValue?: string[];
  value?: string[];
  onChange?: (ids: string[]) => void;
  max?: number;
  placeholder?: string;
  "aria-describedby"?: string;
};

/**
 * A multi-select inside the field shell. Submits `name` once per chosen id, in the order chosen.
 * @param props See {@link MultiSelectProps}.
 */
export const MultiSelect = ({
  name,
  label,
  hint,
  error,
  attempt,
  items,
  defaultValue = [],
  value,
  onChange,
  max,
  placeholder,
  "aria-describedby": describedBy,
}: MultiSelectProps) => {
  const text = useText();
  const { shown, edit } = useShownError(error, attempt);
  const [own, setOwn] = useState<string[]>(defaultValue);
  const [query, setQuery] = useState("");
  const chosen = value ?? own;
  const set = (next: string[]) => {
    edit();
    if (value === undefined) setOwn(next);
    onChange?.(next);
  };
  const byId = new Map(items.map((i) => [i.id, i]));

  const select = (keys: Key[]) => {
    const next = keys.map(String);
    if (max !== undefined && next.length > max) {
      announce(text("inputs.maxReached", { max }));
      return;
    }
    set(next);
    setQuery("");
  };

  return (
    <div className="flex flex-col gap-1">
      <AriaComboBox
        selectionMode="multiple"
        className="flex flex-col gap-1"
        defaultItems={items}
        defaultFilter={foldContains}
        value={chosen}
        onChange={select}
        inputValue={query}
        onInputChange={setQuery}
        isInvalid={Boolean(shown)}
        validationBehavior="aria"
        aria-describedby={describedBy}
      >
        <ShellLabel>{label}</ShellLabel>
        <div className="flex">
          <Input
            className={`${BOX} w-full`}
            placeholder={placeholder}
            onKeyDown={(event) => {
              if (event.key === "Backspace" && query === "" && chosen.length > 0)
                set(chosen.slice(0, -1));
            }}
          />
        </div>
        <ShellNote hint={hint} shown={shown} />
        <InputPopover>
          <ListBox
            className="input-list"
            renderEmptyState={() => (
              <p className="text-muted-fg p-2 text-sm">{text("inputs.noResults")}</p>
            )}
          >
            {(item: InputItem) => (
              <ListBoxItem
                id={item.id}
                textValue={item.label}
                className="rounded-2 data-[focused]:bg-surface-2 cursor-default px-2 py-1 data-[selected]:font-medium forced-colors:data-[focused]:outline"
              >
                {item.label}
              </ListBoxItem>
            )}
          </ListBox>
        </InputPopover>
      </AriaComboBox>
      {chosen.length > 0 ? (
        <TagGroup aria-label={label} onRemove={(keys) => set(chosen.filter((id) => !keys.has(id)))}>
          <TagList className="flex flex-wrap gap-1">
            {chosen.map((id) => (
              <Tag
                key={id}
                id={id}
                textValue={byId.get(id)?.label ?? id}
                className="rounded-2 bg-surface-2 flex items-center gap-1 px-2 py-px text-sm"
              >
                {byId.get(id)?.label ?? id}
                <Button
                  slot="remove"
                  aria-label={text("inputs.removeChip", { label: byId.get(id)?.label ?? id })}
                  className="text-muted-fg"
                >
                  ×
                </Button>
              </Tag>
            ))}
          </TagList>
        </TagGroup>
      ) : null}
      {chosen.map((id) => (
        <HiddenInput key={id} type="hidden" name={name} value={id} />
      ))}
    </div>
  );
};
