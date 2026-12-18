# EMF interface patterns

Use [the token sheet](variables.css) for exact values. Map semantic names to existing theme roles. Keep unspecified dimensions open until the product or a supplied mockup establishes them.

## Example — project directory

Studio Alpha is a fictional workspace. Show a breadcrumb from Home to Projects above a white card on the page surface. Use Inter with the supplied fallback stack. Indicate active navigation with the deep brand color. Keep labels in the product's localization system.

| Project | Status | Action |
| --- | --- | --- |
| Orchard | Draft | Edit |
| Meadow | Complete | View |

Use the table radius, row hover surface and horizontal overflow on narrow screens. Put pagination below the rows. A Status menu offers checkboxes. In this example clearing all selections restores both rows. Choosing Complete shows only Meadow. Reset pagination after filtering. Distinguish an empty workspace from no matching rows. Offer Clear filters in the latter case.

Use text alongside status color. Draft uses neutral and Complete uses success. Keep keyboard focus visible and verify contrast in the rendered theme. Do not assume a status color works as body text.

## Edit project

Open a titled dialog from Edit. Group related fields in two columns when space permits and preserve reading order when stacked. Mark required fields, keep disabled values readable and use the form item margin token. Keep entered values on validation failure. On successful save, refresh the affected row and restore focus to its action. Cancel closes without applying edits.

Use primary and primary-hover for the main action. Confirm destructive actions separately with a clear consequence and a way to cancel. Use the warning surface for contextual alerts. Use a success indicator and one dismissal action for a completion dialog.
