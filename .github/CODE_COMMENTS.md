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
 * Changes its own state before it emits, so that a collapse without `v-model` works too.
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

**In a template,** use `<!-- … -->` in the same way, for example for an attribute that is only there for screen readers.

## What needs one

- **Each component:** what it is responsible for, and what it leaves to the app or to its parent.
- **Each exported function, type and constant in `src/utils/`:** why it exists, and what callers have to do.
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

**Be careful with `@internal`.** In a `/** … */` comment it removes the declaration from the published types. In the older `/* … */` comments it does nothing. So don't change one into the other without comparing `etc/buefy.api.md` after `npm run build`: 3.x can't remove published types.

## Style

- Write short, complete sentences in the present tense.
- Say what is true now. How the code got there belongs in the commit message.
- Link the issue behind a workaround or a bug fix: `(#4402)`.
- Mark unfinished work with `TODO(#issue)`. Without an issue, nobody finds it again.
- When you change code, read its comment again. A wrong comment is worse than none.

## A complete example

```ts
/**
 * Keeps the page from scrolling while an overlay is open.
 *
 * @remarks
 * Locks are counted, so the page stays locked until the last overlay releases it (#4407).
 * Release only a lock that you acquired, once per acquire. Does nothing on a server.
 *
 * @param mode - `keep` also keeps the scroll position, by fixing the body in place
 */
export function lockScroll(mode: ScrollLockMode) {
```

## Existing code

Most comments in Buefy are older than this page. Improve the ones in the code that you change anyway. Don't rewrite whole files in a bug fix, because that hides the fix. A pull request that only changes comments covers one component or one utility.
