# Writing for Apollo

Start with what the reader wants to do. Use “you” for a choice they can make and “we” when walking through an example together. Use the same words for the same thing in the interface, the walkthrough and the recommendation.

## Write the words people need

Use sentence case throughout. Preserve names, acronyms, code and quotes. Keep headings, subtitles and standalone copy to one sentence each.

Suppose someone is searching a project for files. A button should tell them what will change. An empty result should explain what they can try next. A failed search needs a different message.

| Where          | Vague                | Specific                              |
| -------------- | -------------------- | ------------------------------------- |
| Heading        | Search experience    | Find a file                           |
| Button         | Reset                | Clear filters                         |
| No matches     | Nothing here         | No files match “logo” in this folder. |
| Request failed | Something went wrong | We couldn’t search this folder.       |

When a useful action exists, offer it beside the message. “Search all folders” helps someone who found no matches. “Retry” makes sense when a request failed.

Cut redundant labels, branding and asides. Check the edges for filler like “Sample data”, “Try it” or “Saved locally”.

## Show what changes

Carry one example through the explanation. For a mockup, name the visible difference and tie your recommendation to the task. “Keep the folder path visible so you can tell two files named `index.ts` apart.”

For a report, give readers a way to test the claim. Let them search for `index.ts` with paths shown or hidden. Say what the comparison demonstrates and what would need evidence from users.

For documentation, put the task and API together in a heading like “Find a file with `Search`”. Give readers a working first example with imports. Name the file when switching between files. Show only what changes next and explain each value where it affects the screen.

## Estimate engineering work

Express effort only in lines of code, complexity and risk. Give a range when the scope is uncertain and state the assumption behind it. Never give a time estimate.

## Check the result

Follow the example from the beginning. Run commands, check links and try the states you describe. Cut explanations that repeat the controls or code.
