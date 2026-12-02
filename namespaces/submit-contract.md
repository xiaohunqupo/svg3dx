# Registry submit ↔ nsdef validation

Hosts that accept vendor nsdef uploads must call the same checks as the CLI.

## API

```js
import { validateNsdef, validateNsdefFile } from "./validate-nsdef.mjs";

const result = validateNsdef(xmlText, {
  filePath: "upload.xml",
  // optional: catalog object for core pairing
});
// result.ok === true → may write namespaces/<vendor>/… and update registry.xml
// result.issues[] → { severity: "error"|"warning", message, path? }
```

## HTTP sketch (future page / Worker)

`POST /api/nsdef/validate`  
Body: `{ xml: string, vendor?: string }`  
Response: `{ ok: boolean, issues: [...] }`

`POST /api/nsdef/register` (auth required)  
Body: `{ xml, vendor, filename }`  
Server: `validateNsdef` → on success write file + append `registry.xml` entry.

Do not invent a second rule set in the submit UI.
