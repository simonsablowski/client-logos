# Client Logos

A project for displaying client logos.

## Status

Specifications are added incrementally, and the tech stack is not chosen yet.

## Specifications

- The list of client logos is maintained in a JSON config file.
- Each client has its full company name and a logo file name, and the logo files are stored in one folder.
- The initial clients are those of the logo carousel on https://simsab.net, in the same order.

## Maintaining the list

Add each client to `clients.json` and put its logo file into `logos/`. The order in the file is the display order.

```json
{
  "name": "Example Company",
  "logo": "example-company.svg",
  "url": "https://example.com"
}
```

| Field  | Required | Description                                           |
| ------ | -------- | ----------------------------------------------------- |
| `name` | yes      | Client name, also the alternative text of the logo    |
| `logo` | yes      | File name in `logos/` (SVG, PNG, JPG, WebP or AVIF)   |
| `url`  | no       | Link to the client's website, starting with `http(s)` |

Editors that support JSON Schema check entries against `clients.schema.json` while you type.
