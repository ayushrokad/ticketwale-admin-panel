# Floating Component Migration Log

| File | Changes Made |
| :--- | :--- |
| `src/components/ui/SmartPopover.tsx` | **Created** unified Portal + Floating UI auto-flip/shift/resize wrapper around `@base-ui/react/popover`. |
| `src/styles/app.css` | Added `.tw-ctrl-popover.tw-floating-popup` resetting static top/left offsets so Floating UI coordinates control placement cleanly in both `top` and `bottom` directions. |
| `src/components/ui/controls/SelectField.tsx` | Replaced inline absolute popover & manual `wrapRef.contains` listener with `<SmartPopover matchAnchorWidth>`, automatically fixing **Pagination `Rows` dropdown** across all 16 tables. |
| `src/components/ui/controls/MultiSelect.tsx` | Migrated to `<SmartPopover matchAnchorWidth>`, removing `wrapRef.contains` outside-click conflict. |
| `src/components/ui/controls/DatePicker.tsx` | Migrated calendar dialog to `<SmartPopover minWidth={280} maxWidth={340} maxHeight={390}>`. |
| `src/components/ui/controls/DateRangePicker.tsx` | Migrated date-range dialog to `<SmartPopover minWidth={300} maxWidth={380} maxHeight={430}>`. |
| `src/components/ui/DataTable.tsx` | Migrated Columns visibility chooser to `<SmartPopover align="right">` anchored cleanly to the `Columns` button wrapper. |
