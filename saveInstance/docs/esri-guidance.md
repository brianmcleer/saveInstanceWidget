# Esri's developer guidance, and how Save Instance meets it

Esri publishes guidance for building with the ArcGIS Maps SDK for JavaScript, Calcite and ArcGIS
authentication as a set of developer agent skills
([Esri/esri-developer-agent-skills](https://github.com/Esri/esri-developer-agent-skills)). This page
goes down that guidance and says what Save Instance does about each point. Checked against
Experience Builder 1.22, which ships Maps SDK 5.2.0, for widget version 2.1.5.

"Checked" means it was read in the source or covered by a test. "In an app" means it was seen
working in a running Experience Builder app.

## ArcGIS Maps SDK for JavaScript

| Esri's guidance | What Save Instance does | How it was checked |
| --- | --- | --- |
| Use components, not the deprecated Core API widgets (deprecated as of SDK 5.0) | Uses no `esri/widgets` at all. Its interface is jimu-ui inside Experience Builder's widget frame. | Checked: no import of `esri/widgets` in `src` |
| Import from modules, not the deprecated `__esri` types | `Basemap`, `Viewpoint`, `Extent`, `Graphic`, `esri/time/TimeExtent` and `Collection` are imported through Experience Builder's `esri/*` alias, with the 5.x module paths. No `__esri` types in the widget's code. | Checked |
| Pass an `AbortSignal`, and cancel old work before starting new work | Loading a saved view gives `goTo` an `AbortSignal`. Loading a second view cancels the first, and closing the widget cancels whatever is still moving the map. | `runtime/navigation.ts`; test in `tests/navigation.cjs` |
| A cancelled or interrupted `goTo` (`AbortError`, `view:goto-interrupted`) is intentional, not a failure | Neither shows "could not be fully loaded" or reaches telemetry as an error. A cancelled load says nothing and leaves the spinner to the load that replaced it. Any other error still warns. | Test in `tests/navigation.cjs` |
| Reduced motion | The SDK already reduces `goTo` animation in 2D maps. The widget also passes `animate: false` when the person has reduced motion turned on, which covers 3D scenes. The widget's own styles have no animation. | Test in `tests/navigation.cjs` |
| Popups, highlights, watches, `view.ui`, projection and geometry operators | Not used. The widget only reads and sets map state (viewpoint, layer visibility, opacity, filters, labels, basemap, time extent and graphics). | Checked |
| Queries, `where` clauses, display fields | Not applicable. The widget runs no layer queries. A saved definition expression is put back as it was saved; nothing the person types reaches a query. | Checked |
| Layers saved not visible | Visibility is saved and restored like any other setting. A layer that is no longer in the map is skipped and logged to the console. | Checked |
| Localization: translated strings, numbers and dates by locale | Interface strings are in `translations/default.ts` and 39 locales. Dates use the app's locale. Lists of names in the import prompt are joined the way the app's language joins a list. A test checks every key the widget asks for exists. | Test in `tests/strings.cjs` |
| Run the app and test real workflows | Not yet done for 2.1.5. See "Not checked here". | |

## Authentication

| Esri's guidance | What Save Instance does |
| --- | --- |
| Never put secrets in browser code or the app configuration | None. `config.json` holds only capture switches, a limit and a startup view name. |
| Requests for protected data run as the signed-in user; tokens never in the address | The widget makes no requests of its own for map data. It changes the layers already in the map, which load as the signed-in user. |
| Do not make protected content public as a workaround | Saved views stay in the person's own browser (`localStorage`) and in files they choose to download. Nothing is shared or published. |
| Telemetry | The shared GIS Division telemetry module (`src/shared/beacon.ts`, copied from the `_shared` master) posts anonymous usage rows, without signing in, to a public table tagged `exb-beacon-sink`. It sends no usernames, coordinates, attribute values, tokens or query strings, and it is off when no such table exists, when `telemetry: false` is set, or when the browser sends Do Not Track. The public table is a design choice of that shared module, not of this widget. |

## Calcite Design System and accessibility

Save Instance is an Experience Builder widget, so its interface uses Experience Builder's own
components (`jimu-ui`) and the `CalciteIcon` wrapper, and takes its colors from the app's theme.

| Point | What Save Instance does | How it was checked |
| --- | --- | --- |
| Every control has an accessible name | Icon buttons in each row carry an `aria-label` naming the saved view; the help and dismiss buttons carry `title` and `aria-label`. Inputs have labels. | Checked |
| Status changes are announced | Saves, loads, deletes, imports and errors show in a jimu-ui `Alert`, which renders `role="alert"` with `aria-live="polite"` in Experience Builder 1.22. | Checked in the jimu-ui 1.22 bundle |
| Keyboard reachable, visible focus | All controls are jimu-ui buttons, inputs and selects. The file picker is opened from a real button. | Checked; not yet in an app |

## Not checked here

- Behaviour in a running app: two saved views loaded back to back, the widget closed while a view
  is loading, and a load with reduced motion turned on, in both a 2D map and a 3D scene.
- Screen reader output in a running app.
- The new strings added in 2.1.5 fall back to English in the 39 locales until the translation kit
  is run for this widget.
