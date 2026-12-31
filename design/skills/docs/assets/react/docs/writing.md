---
description: Link pages, add notes and format code.
---

# Write a page

## Start with a description

Search engines and `llms.txt` show the description. The heading below it is the title of the page.

```md
---
description: Change how the app looks and behaves.
---

# Settings
```

Level two and three headings appear under **On this page**.

## Link to another page

Link to the Markdown file, as in `[Getting started](./index.md)`. The build stops if the page does not exist.

## Add a note

Put the type on its own line:

```md
> [!TIP]
> Press Cmd+K to search.
```

> [!TIP]
> Press Cmd+K to search.

You can use `NOTE`, `TIP`, `IMPORTANT`, `WARNING` and `CAUTION`.

## Hide optional details

```md
<details>
<summary>The command is not found</summary>

Restart your terminal.

</details>
```

<details>
<summary>The command is not found</summary>

Restart your terminal.

</details>

## Show an image

Save the file in `public/` and link to it from the root, as in `![The settings page](/settings.png)`.
