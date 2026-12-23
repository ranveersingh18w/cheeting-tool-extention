# MCQ AI · Hybrid

Chrome Manifest V3 extension for sending a single message, selected text or a screenshot to a model you choose. The default endpoint is LM Studio on your computer. No build or Node installation is required to use the extension.

## Quick start

Download **mcq-ai-hybrid-2.0.0.zip** from the release assets, unzip it, then load the folder in Chrome. The ZIP is an unpacked extension package, not a one-click installer.

- **Local screenshots** — Start LM Studio with a vision-capable model. Select Custom AI → LM Studio → Load models, choose the exact vision model ID and save. The image goes directly to that model. There is no separate OCR or automatic cloud fallback. The model list alone cannot confirm vision support.
- **Hosted screenshots** — Select MCQ Cloud → Save. The image and guest ID go to the Vercel upload API. No local model is required.
- **First capture** — Open a regular web page, click Select region and drag over a non-sensitive test question. Press Escape to cancel.

## Install locally

1. Open `chrome://extensions` in Chrome and enable Developer mode.
2. Choose **Load unpacked** and select the directory containing this manifest.json. Extract the ZIP first if using a release.
3. Pin MCQ AI and refresh any previously open web pages. After editing code, reload the extension and refresh the page again.

## Connect a model

| Provider | Base URL | Setup |
| --- | --- | --- |
| LM Studio | http://127.0.0.1:1234/v1 | Load a model and start the local server in Developer. Use the port shown there. |
| Ollama | http://127.0.0.1:11434/v1 | Start the app or run `ollama serve`. Install a model first, for example `ollama pull llama3.2` for text. |
| Compatible provider | https://your-host.example/api/v1 | Enter the full API prefix and the provider's bearer token if required. |
| MCQ Cloud | https://examcracker.vercel.app | Choose MCQ Cloud and save. Guest screenshot uploads only. |

1. Choose **Custom AI** and **Settings**. Pick a preset or enter your URL. Bare origins get /v1 automatically. Custom path prefixes are preserved. Only loopback addresses allow plain HTTP.
2. Enter the optional API key without the Bearer prefix. Click **Load models** to query GET /models. Check the selected ID before saving. If discovery is unavailable, type an exact model ID manually.
3. Save and try “Reply with hello”. Keep the popup open until the response arrives. Each message starts a separate request. There is no conversation history.
4. To use page text, highlight it, open the popup and click **Use selection**. Edit the text and click **Send**. Selection alone does not submit it.

Direct mode expects POST /chat/completions with a non-streaming JSON response at choices[0].message.content. Native-only APIs, streaming-only servers, and providers requiring custom authentication headers need an adapter. See [LM Studio compatibility](https://lmstudio.ai/docs/developer/openai-compat) and [Ollama compatibility](https://docs.ollama.com/api/openai-compatibility).

## Screenshots

Choose **Select region** and drag over the question. Escape cancels. **Send visible tab** sends the entire visible tab immediately. Answers appear on the page and may be visible to page scripts. Avoid sensitive pages. Direct mode sends a PNG data URL as image_url and needs a vision model. For text-only models use page selection or type the prompt. No external OCR fallback runs in direct mode.

The popup always works as the trigger on ordinary HTTP(S) pages. Optional triple click or Ctrl/Command + Shift + A also starts capture without another confirmation. Chrome or a website may reserve the shortcut. Leave extra triggers off if accidental captures are a concern. Browser-internal pages and restricted sites do not support capture through this content script.

## Data and access

- The extension requests access across sites for page triggers, screenshot capture and user-configured providers. It uses activeTab and scripting for selected text.
- Local storage holds preferences and a generated guest ID. New API keys are scoped to the saved base URL in Chrome session storage. Re-enter them after a browser restart or extension reload. Changing the URL clears the key field. Old Gemini settings are unused.
- Choose a local model and loopback URL for offline use. The extension never retries against a different provider. Check your server's own upstream routing before sending private content.
- MCQ Cloud sends a PNG and guest device ID to POST /api/upload-image. It expects a completed answer. No custom key or password goes to this route. Cloud text chat requires a separate server endpoint.

## Troubleshooting and tests

If discovery fails, verify the server is running, the port is correct, and browser access is allowed for this extension. Check the [Ollama origin guidance](https://docs.ollama.com/faq) if requests return 403. A successful model list does not verify inference. If text works but images fail, check vision support and image limits.

Run `node --test tests/*` with Node 24 from the repository root. Tests use mocks. To smoke-test manually, send text, try a small region with a vision model, then stop the local server and verify an error appears without a cloud retry.
