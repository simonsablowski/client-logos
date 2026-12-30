# Client Logos

A project for displaying client logos.

## Status

Specifications are added incrementally. The page is plain HTML, CSS and JavaScript without dependencies or a build step.

## Specifications

- The list of client logos is maintained in a JSON config file.
- Each client has its full company name and a logo file name, and the logo files are stored in one folder.
- The initial clients are those of the logo carousel on https://simsab.net, in carousel order in the file.
- Further clients come from a document of past client engagements. One-time gigs and trainings are included, with priority 3 for well-known companies and priority 4 for the others. Unaccepted quotes are left out.
- A web page displays the logos using its full width and height, and sizes them relative to the available space.
- Each client has a priority from 1 to 4. More important references get bigger logos. A priority 1 logo is three times as wide and high as a priority 3 logo, a priority 2 logo twice, and a priority 4 logo three quarters.
- Logos are sorted by priority, the most important first.
- A thin line separates the logos of different priorities.
- Logos are SVG files wherever a suitable one is available.

## Running locally

```
npm start
```

Then open http://localhost:4173. Opening `index.html` directly as a file does not work, because the browser does not let it read `clients.json`.

## Maintaining the list

Add each client to `clients.json` and put its logo file into `logos/`. Logos are displayed by priority, and clients with the same priority appear in the order of the file.

```json
{
  "name": "Example Company",
  "logo": "example-company.svg",
  "priority": 2,
  "url": "https://example.com"
}
```

| Field      | Required | Description                                           |
| ---------- | -------- | ----------------------------------------------------- |
| `name`     | yes      | Client name, also the alternative text of the logo    |
| `logo`     | yes      | File name in `logos/` (SVG, PNG, JPG, WebP or AVIF)   |
| `priority` | yes      | 1 (most important, biggest logo), 2, 3 or 4           |
| `url`      | no       | Link to the client's website, starting with `http(s)` |

Editors that support JSON Schema check entries against `clients.schema.json` while you type.
