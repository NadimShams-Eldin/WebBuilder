# SVG execution contexts for imported assets

> **Status:** Research complete; no implementation change.  
> **Project:** `D:\ForWork\Ai-Work\Qatma\WebBuilder`  
> **Repository snapshot reviewed:** branch `feat/a11y-editor-chrome-2026-12-12`, HEAD `e52ad79` (the working tree already contained unrelated changes before this note was added).  
> **Primary specification snapshot:** W3C SVG 2 Candidate Recommendation Snapshot, 06 October 2026.  
> **Sources accessed:** 2026-12-13.

## Question and scope

This note asks one narrow question: **does an SVG file behave differently when it is rendered as an image than when it is loaded as a document, and what does that mean for rejecting scripted SVG imported into WebBuilder?**

The answer is context-sensitive:

- In the image context described by SVG 2 and MDN, SVG is handled with script execution and external references disabled; declarative animation may remain available. ([SVG 2 §2.3](https://www.w3.org/TR/2026/CR-SVG2-20261006/conform.html#referencing-modes), [MDN “SVG as an image”](https://developer.mozilla.org/en-US/docs/Web/SVG/Guides/SVG_as_an_image#restrictions))
- SVG opened directly, or embedded as a document, is not subject to those image-context restrictions. It may be processed in a mode that permits script execution and external references. ([SVG 2 §§2.2.2 and 2.3](https://www.w3.org/TR/2026/CR-SVG2-20261006/conform.html#referencing-modes), [MDN “SVG as an image”](https://developer.mozilla.org/en-US/docs/Web/SVG/Guides/SVG_as_an_image#restrictions))
- Inline SVG in an HTML document follows the host document's processing mode; it is not equivalent to an external SVG loaded through `<img>`. ([SVG 2 §2.3](https://www.w3.org/TR/2026/CR-SVG2-20261006/conform.html#referencing-modes), [MDN “Scripting SVG with JavaScript”](https://developer.mozilla.org/en-US/docs/Web/SVG/Guides/Scripting#where_scripts_run))

The practical consequence for WebBuilder is that rejecting SVG `<script>` elements and script event attributes is justified. The editor preview uses `<img>`, but the export writes a standalone `.svg` file. A consumer can open that file directly or embed it as a document, where the image-mode restrictions do not apply. ([`src/export/site.ts:21-27`](../../src/export/site.ts#L21-L27), [`src/export/site.ts:61-76`](../../src/export/site.ts#L61-L76), [SVG 2 §2.3](https://www.w3.org/TR/2026/CR-SVG2-20261006/conform.html#referencing-modes), [MDN “Scripting SVG with JavaScript”](https://developer.mozilla.org/en-US/docs/Web/SVG/Guides/Scripting#where_scripts_run))

This note does not claim that either context makes arbitrary SVG universally safe. It also does not treat WebBuilder's current pattern-based check as a complete SVG sanitizer ([`src/editor/assets.ts:33-41`](../../src/editor/assets.ts#L33-L41)).

## Decisive specification text

SVG 2 defines script execution broadly:

> “Script execution is the execution of any SVG ‘script’ elements, script found in event attributes (such as ‘onclick’ on SVG elements), or any other script defined by other Web platform features used in the document … When script execution is disabled in an SVG document, no script in the document must be run.”

([W3C SVG 2, §2.2.1 “Features”](https://www.w3.org/TR/2026/CR-SVG2-20261006/conform.html#features))

For a directly viewed document, SVG 2 says:

> “When an SVG document is viewed directly, it is expected to be displayed using the most comprehensive processing mode supported by the user agent.”

([W3C SVG 2, §2.3 “Processing modes for SVG sub-resource documents”](https://www.w3.org/TR/2026/CR-SVG2-20261006/conform.html#referencing-modes))

The most comprehensive mode, dynamic interactive mode, “imposes no restrictions on any feature of the SVG language” and lists script execution and external references as enabled. SVG 2 allows a conforming implementation to support only a restricted feature set and ties direct viewing to the most comprehensive mode _supported by the user agent_, so “may permit script execution” is more precise than “will always execute.” ([W3C SVG 2, §2.1 “Overview”](https://www.w3.org/TR/2026/CR-SVG2-20261006/conform.html#conformance-overview), [§2.2.2 “Dynamic interactive mode”](https://www.w3.org/TR/2026/CR-SVG2-20261006/conform.html#dynamic-interactive-mode), [§2.3](https://www.w3.org/TR/2026/CR-SVG2-20261006/conform.html#referencing-modes))

WHATWG HTML independently constrains `<img>` sources:

> The `src` URL must reference “a non-interactive, optionally animated, image resource that is neither paged nor scripted.”

The HTML standard then explains that these definitions “preclude SVG files with script.” ([WHATWG HTML, §4.8.3 “The `img` element”](https://html.spec.whatwg.org/multipage/embedded-content.html#the-img-element))

## Execution-context comparison

| Context                                                                      | Processing model and script treatment                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | Remaining limits                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| ---------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| External SVG referenced by HTML `<img>`, a CSS image value, or SVG `<image>` | SVG 2 **must** use secure animated mode when declarative animation is supported, otherwise secure static mode, for an SVG referenced by SVG `<image>`. It says the same modes are **expected** for HTML `<img>` and for CSS properties taking an `<image>` data type. Both modes specify script execution `no` and external references `no`; declarative animation can remain enabled. ([SVG 2 §2.3](https://www.w3.org/TR/2026/CR-SVG2-20261006/conform.html#referencing-modes), [§2.2.4](https://www.w3.org/TR/2026/CR-SVG2-20261006/conform.html#secure-animated-mode), [§2.2.6](https://www.w3.org/TR/2026/CR-SVG2-20261006/conform.html#secure-static-mode), [MDN “SVG as an image”](https://developer.mozilla.org/en-US/docs/Web/SVG/Guides/SVG_as_an_image#restrictions)) | “External references” in SVG 2 excludes same-document references and `data:` URL references, so “external references disabled” does not mean that every possible nested payload is excluded. ([SVG 2 §2.2.1](https://www.w3.org/TR/2026/CR-SVG2-20261006/conform.html#features))                                                                                                                                                                                 |
| SVG opened directly as the top-level document                                | SVG 2 expects the most comprehensive processing mode supported by the user agent; that mode can permit script execution and external references. MDN's browser-facing summary states that scripts in a standalone SVG “run when the file is loaded as a document: opened directly.” ([SVG 2 §§2.2.2 and 2.3](https://www.w3.org/TR/2026/CR-SVG2-20261006/conform.html#referencing-modes), [MDN “Scripting SVG with JavaScript”](https://developer.mozilla.org/en-US/docs/Web/SVG/Guides/Scripting#where_scripts_run))                                                                                                                                                                                                                                                            | The standard ties direct viewing to the mode supported by the user agent, so these sources do not promise that every script runs in every browser. ([SVG 2 §§2.1 and 2.3](https://www.w3.org/TR/2026/CR-SVG2-20261006/conform.html#referencing-modes))                                                                                                                                                                                                           |
| Inline `<svg>` inside an HTML document                                       | SVG 2 says an inline fragment “must use a processing mode that matches that of the host document.” Its script therefore participates in the host document's scripting model rather than the external-file image model. ([SVG 2 §2.3](https://www.w3.org/TR/2026/CR-SVG2-20261006/conform.html#referencing-modes), [MDN “Scripting SVG with JavaScript”](https://developer.mozilla.org/en-US/docs/Web/SVG/Guides/Scripting#where_scripts_run))                                                                                                                                                                                                                                                                                                                                    | Inline SVG is not the same case as a separately fetched asset: MDN describes inline SVG elements as nodes in the HTML document, whereas a standalone SVG file is loaded as a document. ([MDN “Scripting SVG with JavaScript”](https://developer.mozilla.org/en-US/docs/Web/SVG/Guides/Scripting#where_scripts_run))                                                                                                                                              |
| SVG embedded with `<object>`                                                 | WHATWG HTML says an `<object>` may represent an external resource “as an image or as a child navigable.” `image/svg+xml` is an XML MIME type because its subtype ends in `+xml`; the HTML handler creates a child navigable for an XML MIME type. SVG 2's own example lists an unsandboxed `<object>` as `dynamic interactive` and scripted interaction as `allowed`. ([WHATWG HTML, §4.8.7 “The `object` element”](https://html.spec.whatwg.org/multipage/iframe-embed-object.html#the-object-element), [WHATWG MIME Sniffing, §4.6](https://mimesniff.spec.whatwg.org/#xml-mime-type), [SVG 2 §2.3.1](https://www.w3.org/TR/2026/CR-SVG2-20261006/conform.html#examples))                                                                                                      | The `<object>` algorithm is resource-type dependent, so the exact resource and response metadata still matter. The W3C example is illustrative and says expected modes may change with HTML or CSS.                                                                                                                                                                                                                                                              |
| SVG embedded with `<iframe>`                                                 | An `<iframe>` represents a child navigable containing the page identified by `src`, so an SVG there is a separate document rather than an image. With `sandbox` present, scripts are disabled unless `allow-scripts` is granted; without that restriction, the document may run scripts. ([WHATWG HTML, §4.8.5 “The `iframe` element”](https://html.spec.whatwg.org/multipage/iframe-embed-object.html#the-iframe-element), [MDN “Scripting SVG with JavaScript”](https://developer.mozilla.org/en-US/docs/Web/SVG/Guides/Scripting#where_scripts_run))                                                                                                                                                                                                                          | A sandbox is an embedding control, not a property of the SVG file. WHATWG also warns that sandboxing hostile content is “of minimal help” if the user is convinced to visit it directly. ([WHATWG HTML, `iframe` sandbox rules](https://html.spec.whatwg.org/multipage/iframe-embed-object.html#attr-iframe-sandbox))                                                                                                                                            |
| SVG embedded with `<embed>`                                                  | MDN lists `<embed>` with direct navigation, `<iframe>`, and `<object>` as document contexts in which a standalone SVG's scripts run, and says image-context restrictions do not apply there. ([MDN “SVG as an image”](https://developer.mozilla.org/en-US/docs/Web/SVG/Guides/SVG_as_an_image#restrictions), [MDN “Scripting SVG with JavaScript”](https://developer.mozilla.org/en-US/docs/Web/SVG/Guides/Scripting#where_scripts_run))                                                                                                                                                                                                                                                                                                                                         | The current WHATWG `<embed>` algorithm is plugin-oriented: absent a plugin-supported type it displays no plugin, while a supported type is loaded into a child navigable. ([WHATWG HTML, §4.8.6 “The `embed` element”](https://html.spec.whatwg.org/multipage/iframe-embed-object.html#the-embed-element)) This is a notable divergence from MDN's summary; a current browser test would be needed to settle behavior for a particular product and SVG response. |

### The boundary is explicit

MDN summarizes the boundary explicitly:

> “the above restrictions are specific to image contexts; they don't apply when SVG content is viewed directly, or when it's embedded as a document via the `<iframe>`, `<object>`, or `<embed>` elements.”

([MDN “SVG as an image”](https://developer.mozilla.org/en-US/docs/Web/SVG/Guides/SVG_as_an_image#restrictions))

The same page lists JavaScript disabled and external resources blocked in image contexts. It also notes that external resources can still be supplied through inline `data:` URLs. ([MDN “SVG as an image”](https://developer.mozilla.org/en-US/docs/Web/SVG/Guides/SVG_as_an_image#restrictions))

SVG 2's example table records scripted interaction as `allowed` for the unsandboxed `<object>` example and `disabled` for the sandboxed `<iframe>`, `<img>`, and CSS-background examples. The section warns that the expected modes are subject to future HTML or CSS changes. The published table's header row omits an iframe column label even though its body and live-example row contain a sandboxed iframe cell, so the examples should be treated as illustrative. ([SVG 2 §2.3.1](https://www.w3.org/TR/2026/CR-SVG2-20261006/conform.html#examples))

## Implications for WebBuilder

### 1. The exported file's possible context justifies rejecting scripted SVG

The repository currently uses `<img>` in two relevant places:

- the editor asset thumbnail renders `asset.src` in an `<img>` element ([`src/components/AssetLibrary.tsx:56-60`](../../src/components/AssetLibrary.tsx#L56-L60)); and
- generated image nodes render as `<img src="…">` ([`src/editor/render.ts:309-312`](../../src/editor/render.ts#L309-L312)).

For a site export, WebBuilder writes SVG assets as standalone files under `assets/` with a `.svg` extension ([`src/export/site.ts:21-27`](../../src/export/site.ts#L21-L27), [`src/export/site.ts:61-76`](../../src/export/site.ts#L61-L76), [`src/export/site.ts:100-121`](../../src/export/site.ts#L100-L121)). The generated page therefore uses the image context, but the exported file also has its own URL. Opening that URL directly, or embedding it as a document elsewhere, moves the same bytes into a context where the image-mode restrictions do not apply. ([SVG 2 §2.3](https://www.w3.org/TR/2026/CR-SVG2-20261006/conform.html#referencing-modes), [MDN “SVG as an image”](https://developer.mozilla.org/en-US/docs/Web/SVG/Guides/SVG_as_an_image#restrictions))

That context makes the current guard's purpose sound: **one asset can have more than one execution context**, and validating only the context used by the editor preview would under-specify the trust boundary.

### 2. The current guard covers SVG script elements and event attributes

`isSafeAsset()` decodes an SVG data URL, lowercases its text, rejects text containing `<script`, and rejects an event-handler-shaped `on…=` attribute ([`src/editor/assets.ts:33-41`](../../src/editor/assets.ts#L33-L41)). This aligns with SVG 2's definition of script execution, which includes both `<script>` elements and script in event attributes such as `onclick` ([SVG 2 §2.2.1](https://www.w3.org/TR/2026/CR-SVG2-20261006/conform.html#features)).

Project JSON sanitization calls the guard ([`src/editor/projectJson.ts:327-341`](../../src/editor/projectJson.ts#L327-L341)), and the export path calls it again before writing an asset to the site ([`src/export/site.ts:61-76`](../../src/export/site.ts#L61-L76)). The existing export test verifies that a scripted SVG is dropped both by project sanitization and by site export ([`src/export/site.test.ts:125-197`](../../src/export/site.test.ts#L125-L197)).

### 3. The guard is defense in depth, not a complete sanitizer

`isSafeAsset()` is a literal string-pattern check, not XML parsing plus an SVG allowlist. This research therefore does **not** claim that the implementation rejects every possible form of active or externally loaded SVG content. A complete security policy would need a separately specified policy for URLs, links, CSS, `foreignObject`, external resources, and any other active features, based on the contexts the product actually permits.

The standards draw the same boundary: restricted image mode does not make arbitrary SVG “safe,” and document mode does not prove that every script runs. ([SVG 2 §§2.2–2.3](https://www.w3.org/TR/2026/CR-SVG2-20261006/conform.html#processing-modes), [MDN “SVG as an image”](https://developer.mozilla.org/en-US/docs/Web/SVG/Guides/SVG_as_an_image#restrictions))

### 4. Guard coverage must not be generalized beyond the paths that call it

The inspected direct local-file ingestion path checks MIME type and size in `readFileAsAsset()` but does not itself call `isSafeAsset()` ([`src/editor/assets.ts:242-266`](../../src/editor/assets.ts#L242-L266)). The store's `addAsset` and `replaceAsset` actions commit the result of that helper directly ([`src/editor/storeAssets.ts:59-103`](../../src/editor/storeAssets.ts#L59-L103)). By contrast, the project-JSON and export paths do call the guard.

This note does not change that behavior. It records the distinction so the existing guard is not described as covering every possible ingestion route.

## What the sources do not establish

1. **They do not establish that either context is universally safe.** Image mode disables SVG script execution and external references, but still allows declarative animation and does not itself define a complete safe-SVG allowlist. Document mode removes the image-mode restrictions but does not by itself prove that every other SVG feature is harmless. ([SVG 2 §§2.2–2.3](https://www.w3.org/TR/2026/CR-SVG2-20261006/conform.html#processing-modes), [MDN “SVG as an image”](https://developer.mozilla.org/en-US/docs/Web/SVG/Guides/SVG_as_an_image#restrictions))
2. **They do not guarantee that a script in a directly viewed SVG runs in every user agent.** SVG 2 ties direct viewing to the most comprehensive mode _supported by the user agent_; separately, the HTML standard shows that an embedding control such as an iframe sandbox can disable script execution. ([SVG 2 §§2.2.2 and 2.3](https://www.w3.org/TR/2026/CR-SVG2-20261006/conform.html#referencing-modes), [WHATWG HTML `iframe` sandbox rules](https://html.spec.whatwg.org/multipage/iframe-embed-object.html#attr-iframe-sandbox))
3. **They do not give a complete browser-by-browser execution matrix.** This was a standards and repository review; no browser automation was run. SVG 2 itself warns that the example modes may change as HTML and CSS change. ([SVG 2 §2.3.1](https://www.w3.org/TR/2026/CR-SVG2-20261006/conform.html#examples))
4. **They do not fully settle current `<embed>` behavior for SVG.** MDN describes `<embed>` as a document context, while the current WHATWG algorithm is plugin-oriented. That discrepancy requires a targeted browser test if `<embed>` becomes a supported WebBuilder context. ([MDN “SVG as an image”](https://developer.mozilla.org/en-US/docs/Web/SVG/Guides/SVG_as_an_image#restrictions), [WHATWG HTML §4.8.6](https://html.spec.whatwg.org/multipage/iframe-embed-object.html#the-embed-element))
5. **They do not turn the current literal checks into a complete XML/SVG security sanitizer.** They demonstrate why script elements and script event attributes need rejection; they do not enumerate every active or externally loaded SVG construct.
6. **They do not evaluate WebBuilder's response headers, CSP, sandboxing, origin separation, or hosting configuration.** The conclusions here concern SVG execution context and the repository paths inspected, not an end-to-end deployment penetration test.

## Conclusion

WebBuilder should reject SVG script elements and script event attributes in imported project assets and exported SVG files. The primary justification is contextual: the editor preview uses `<img>`, but the export creates a standalone SVG file whose direct/document contexts do not inherit image-mode script restrictions. The current project-JSON and export guards provide defense in depth around the contexts WebBuilder currently supports; the direct local-file ingestion path described above does not yet share that guard. Neither the guard nor image rendering alone proves that an SVG is safe, and the guard is not a complete SVG sanitizer. ([SVG 2 §2.3](https://www.w3.org/TR/2026/CR-SVG2-20261006/conform.html#referencing-modes), [MDN “Scripting SVG with JavaScript”](https://developer.mozilla.org/en-US/docs/Web/SVG/Guides/Scripting#where_scripts_run), [`src/editor/projectJson.ts:327-341`](../../src/editor/projectJson.ts#L327-L341), [`src/export/site.ts:61-76`](../../src/export/site.ts#L61-L76), [`src/editor/assets.ts:242-266`](../../src/editor/assets.ts#L242-L266))

## Sources

All sources were accessed on **2026-12-13**.

1. **W3C: Scalable Vector Graphics (SVG) 2**, Candidate Recommendation Snapshot, 06 October 2026:
   - [Overview and status](https://www.w3.org/TR/2026/CR-SVG2-20261006/)
   - [§2.2 Processing modes](https://www.w3.org/TR/2026/CR-SVG2-20261006/conform.html#processing-modes)
   - [§2.3 Processing modes for SVG sub-resource documents](https://www.w3.org/TR/2026/CR-SVG2-20261006/conform.html#referencing-modes)
   - [§2.3.1 Examples](https://www.w3.org/TR/2026/CR-SVG2-20261006/conform.html#examples)
2. **WHATWG: HTML Living Standard** (last updated 12 December 2026 when consulted):
   - [§4.8.3 The `img` element](https://html.spec.whatwg.org/multipage/embedded-content.html#the-img-element)
   - [§4.8.5 The `iframe` element](https://html.spec.whatwg.org/multipage/iframe-embed-object.html#the-iframe-element)
   - [§4.8.6 The `embed` element](https://html.spec.whatwg.org/multipage/iframe-embed-object.html#the-embed-element)
   - [§4.8.7 The `object` element](https://html.spec.whatwg.org/multipage/iframe-embed-object.html#the-object-element)
3. **WHATWG: MIME Sniffing Standard**, [§4.6 MIME type groups](https://mimesniff.spec.whatwg.org/#xml-mime-type).
4. **MDN Web Docs** (supporting browser-facing documentation):
   - [SVG as an image](https://developer.mozilla.org/en-US/docs/Web/SVG/Guides/SVG_as_an_image)
   - [Scripting SVG with JavaScript](https://developer.mozilla.org/en-US/docs/Web/SVG/Guides/Scripting)
