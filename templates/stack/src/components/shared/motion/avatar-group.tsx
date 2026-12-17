/**
 * @file avatar-group.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description Avatar group fan-out: overlapping avatars spread apart on hover or keyboard
 *   focus, and the focused one shows its name. Every avatar is named for screen readers.
 * @whererun [CLIENT]
 */

"use client";

import { motion } from "motion/react";
import { useState } from "react";
import { Img } from "@/components/shared/img";
import { SPRING_LAYOUT } from "@/constants/motion";

/** One person in the group. */
export type AvatarPerson = { name: string; src?: string };

const initials = (name: string): string =>
  name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");

/**
 * Overlapping avatars that fan out.
 * @param props.label Name of the group, e.g. "Reviewers".
 * @param props.people Who to show, in order.
 */
export const AvatarGroup = ({ label, people }: { label: string; people: AvatarPerson[] }) => {
  const [hover, setHover] = useState(false);
  const [focus, setFocus] = useState(false);
  const open = hover || focus;
  return (
    <ul
      data-avatar-group=""
      data-open={String(open)}
      aria-label={label}
      className={`flex ${open ? "gap-1" : "-space-x-2"}`}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      onFocus={() => setFocus(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setFocus(false);
      }}
    >
      {people.map((person) => (
        <motion.li
          key={person.name}
          layout
          transition={SPRING_LAYOUT}
          data-avatar=""
          tabIndex={0}
          title={person.name}
          className="bg-secondary text-secondary-fg ring-surface-0 grid size-5 place-items-center overflow-hidden rounded-full text-xs font-medium ring-2"
        >
          <span className="sr-only">{person.name}</span>
          {person.src ? (
            <Img
              src={person.src}
              alt=""
              width={32}
              height={32}
              className="size-full object-cover"
            />
          ) : (
            <span aria-hidden="true">{initials(person.name)}</span>
          )}
        </motion.li>
      ))}
    </ul>
  );
};
