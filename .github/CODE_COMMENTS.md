# Code comments

A comment tells the reader what the code can't: why it exists, what it relies on, and what breaks if it changes. The code already says what it does.

This is close to the documentation comments of C#. The syntax is [TSDoc](https://tsdoc.org), so editors show the text when you hover over a name, in Buefy and in apps that use it.

## The test

Cover the comment and read only the code. If you could have written the comment from that, delete it. If not, keep it.

```ts
// No: repeats the code
/* Toggle and emit events */
toggle() {

// Yes: says what you would otherwise have to find out
/**
 * Also changes its own state, so that a collapse without `v-model` works.
 */
toggle() {
```

If a comment explains a confusing name or a long function, fix the name or split the function first.

## What to explain

Answer the questions that apply. Most code needs one or two of them, and simple code needs none.

| Question                        | Example                                                                                           |
| ------------------------------- | ------------------------------------------------------------------------------------------------- |
| **Why does it exist?**          | Vue 3.4 can run `beforeUnmount()` before `mounted()`, so the setup would never be undone (#4402). |
| **What do callers have to do?** | Release only a lock that you acquired, once per acquire.                                          |
| **What breaks if I change it?** | The state is on the document, because each UMD bundle has its own copy of this module.            |
| **Why not the obvious way?**    | `indexOf` fails here, because Vue may wrap one of the two objects in a proxy.                     |
| **When does it not apply?**     | Does nothing on a server.                                                                         |

## Where comments go

**`/** … */` above a declaration** is for people who use it: exported functions, types and constants, components, props, methods, and anything with a rule that callers must follow. Editors only show comments that start with two asterisks. They ignore `/* … */`.

**`//` inside a function** is for people who change it. Put it right above the surprising line.

**In a template,** prefer a comment in the script. `<!-- … -->` is part of the published code and of the page in every app, so keep it short. Never put one next to the root element: the component then has two root nodes in production, and loses the `class` and other attributes that the app sets.

## What needs one

- **Each component:** what it is responsible for, and what it leaves to the app or to its parent.
- **Each exported function, type and constant in `src/utils/`:** why it exists, and what callers have to do. Skip it if the name says everything, such as `isNil`. If nothing in the library uses a published one, say so.
- **Props,** if the name and type leave something open: a unit, what an empty value means, or another prop that it depends on. The docs in `packages/docs` stay the full reference.
- **Workarounds** for a browser, a Vue version or a bug: the reason, the issue, and when they can go.

## Tags

The first sentence is the summary, like `<summary>` in C#. Use a tag only if it adds something.

| C#            | Here              | Use it for                                                          |
| ------------- | ----------------- | ------------------------------------------------------------------- |
| `<summary>`   | first sentence    | What it is for, in one sentence                                     |
| `<remarks>`   | `@remarks`        | The reasons, if they need more than a sentence or two               |
| `<param>`     | `@param name - …` | What the name and type don't say. Never the type: TypeScript has it |
| `<returns>`   | `@returns`        | A special result, such as `null` when nothing matches               |
| `<exception>` | `@throws`         | What throws, and when                                               |
| `<example>`   | `@example`        | A call that is hard to guess                                        |
| `<see>`       | `{@link name}`    | Related code                                                        |
| `[Obsolete]`  | `@deprecated`     | What to use instead, and since when                                 |

**Be careful with `@internal`.** It removes an exported declaration from the published types, in every kind of comment. Don't add it to something that is already published, because 3.x can't remove published types, and don't delete it by accident. Compare `etc/buefy.api.md` after `npm run build`.

## Style

- Write short, complete sentences in the present tense.
- Say what is true now. How the code got there belongs in the commit message.
- Link the issue behind a workaround or a bug fix: `(#4402)`.
- Keep the link to the source of code that came from somewhere else.
- Mark unfinished work with `TODO(#issue)`, and known bugs with `FIXME(#issue)`. Without an issue, nobody finds it again.
- When you change code, read its comment again. A wrong comment is worse than none.

## A complete example

```ts
/**
 * Keeps the page from scrolling while an overlay is open.
 *
 * @remarks
 * Modal, Sidebar and Dropdown share the locks. Each mode is counted, so closing one of two open
 * overlays keeps the page locked until the last one releases it (#4407). Release only a lock
 * that you acquired, once per acquire. Does nothing on a server.
 */
export function lockScroll(mode: ScrollLockMode) {
```

## Existing code

Most comments in Buefy are older than this page. Improve the ones in the code that you change anyway. Don't rewrite whole files in a bug fix, because that hides the fix. A pull request that only changes comments covers one component or one utility.
