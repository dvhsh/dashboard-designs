/**
 * @file page.tsx
 * @author {{owner}} (@{{github}})
 * @created {{created}}
 * @description The accessibility statement: the target, known limitations, how to report a problem, and where to go if no one answers. Public: no sign-in needed.
 * @whererun [SERVER]
 */

import type { Metadata } from "next";
import { A11Y_STATEMENT, contactLine } from "@/constants/a11y";
import { env } from "@/lib/env";

export const metadata: Metadata = { title: "Accessibility" };

/** The accessibility statement. */
const AccessibilityPage = () => {
  const contact = contactLine(env.A11Y_CONTACT);
  return (
    <main id="main" className="mx-auto flex max-w-prose flex-col gap-4 p-6">
      <h1 className="text-2xl font-semibold">Accessibility</h1>
      <p>
        We aim for this app to meet {A11Y_STATEMENT.target}. It is checked by automated tests on
        every change and by a manual screen-reader pass.
      </p>
      <h2 className="text-lg font-semibold">Known limitations</h2>
      {A11Y_STATEMENT.limitations.length ? (
        <ul className="list-disc pl-6">
          {A11Y_STATEMENT.limitations.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      ) : (
        <p>None known.</p>
      )}
      <h2 className="text-lg font-semibold">Report a problem</h2>
      <p>
        If something does not work for you, tell us:{" "}
        {contact.href ? <a href={contact.href}>{contact.text}</a> : contact.text} We reply within 30
        days.
      </p>
      <p>If we do not respond within 30 days you can contact your national enforcement body.</p>
      <p className="text-muted-fg text-sm">Last reviewed {A11Y_STATEMENT.reviewed}.</p>
    </main>
  );
};

export default AccessibilityPage;
