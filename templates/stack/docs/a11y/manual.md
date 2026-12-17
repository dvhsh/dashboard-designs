# Manual accessibility pass

Automated checks find about a third of real problems. This pass covers the rest. It takes about
30 minutes. Run it before each release that changes a page, and record the date in `acr.md`.

Use VoiceOver on macOS (Cmd+F5) with Safari, VoiceOver on iOS, and NVDA on Windows with Firefox
or Chrome. Each step lists what you do and what you should hear. Anything else is a finding.

## sr-sign-in

1. Open `/sign-in`. Expect the page title "Sign in" and the heading "Sign in, heading level 1".
2. Tab to email and password. Expect each label read with the field ("Email, edit text").
3. Let the password manager fill the form. Paste into the password field. Both must work.
4. Submit with a wrong password. Expect the error read once, and focus on or near the field.
5. If two-factor is on: the code field announces "one-time code"; autofill from SMS or the
   authenticator works.

## sr-overview

1. Open `/overview` signed in. Use the skip link first: expect "Skip to content, link", and
   Enter moves to the main heading.
2. Move by headings (VO+Cmd+H / H). The outline reads in order with no gaps.
3. Each stat reads as label then value, not value alone. The traffic chart reads its title and
   summary; "Show data" opens a table you can read cell by cell.
4. Refresh the data. Expect a short polite announcement, not a re-read of the page.

## sr-records

1. Open `/records`. The table reads its caption and column headers.
2. Sort a column. Expect "sorted ascending" (or descending) announced on the header.
3. Type in the filter. After a pause, expect the result count announced once.
4. Page forward. Expect focus to stay on the pager and the new page range announced.
5. At 400% zoom (or 320 px wide), the table scrolls inside its own box; the page does not.

## sr-dialog

1. Open a confirm dialog (delete a record). Focus moves into the dialog; the title is read.
2. Tab cycles inside the dialog only. Escape closes it and focus returns to the button that
   opened it.

## sr-toast

1. Delete a record. Expect the toast message announced once, politely.
2. Reach "Undo" with the keyboard before the toast leaves; hovering or focusing the toast pauses
   it. Undo restores the record and announces it.

## sr-settings

1. Open `/settings` (the bench cannot load it). Headings, fields and buttons read with names.
2. Save the name. Expect "Saved" announced, without focus moving.
3. Turn on two-factor. The QR code has a text alternative and the secret can be copied as text.
4. Add a passkey. The browser prompt opens from a button press; cancelling it says so.

## content

1. Every link and button says where it goes or what it does, out of context (VO rotor links list).
2. Page titles differ per page and name the page first.
3. Instructions never rely on shape, colour, position or sound alone.
4. Error messages say what went wrong and how to fix it; suggestions are offered where known.
5. Any part in another language is marked with `lang`.

## consistency

1. The sidebar, header and Accessibility link sit in the same place, same order, on every page.
2. Controls with the same job have the same name on every page.
3. Nothing changes context on focus or on input alone (no auto-submit on select).
4. A multi-step flow never asks for the same information twice.

## contrast

1. With a colour picker (or DevTools' contrast readout), check in light and dark: control borders,
   the focus outline, chart lines and the selected-row fill each reach 3:1 against what is next
   to them. Text contrast is checked by bench:axe.

## motion

1. Turn on Reduce Motion. Nothing slides, bounces or scales; fades only.
2. Anything that moves for more than 5 seconds can be paused. Nothing flashes more than 3 times a
   second.
3. No time limit, or the user can extend it.

## pointer

1. Every drag has a click or tap alternative (`DRAG_REVIEWED` lists them).
2. Actions fire on release, not press, and moving off the target cancels.
3. Nothing depends on device motion or a multi-finger gesture.
4. A visible label is part of the control's accessible name (Voice Control: "click Save").

## hover

1. Tooltips and popovers that open on hover or focus stay while the pointer moves onto them,
   close with Escape, and do not hide what they describe.

## media

1. The template ships no audio or video. If an app adds some: captions, transcripts and audio
   description apply, and nothing plays sound on its own.

## orientation

1. Rotate a phone or tablet. Every page works in portrait and landscape.
