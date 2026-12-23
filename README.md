# MCQ AI · Hybrid

Ask a question without leaving the page. Highlight text or draw a box around a multiple-choice question, then read the model’s response in Chrome. Choose a model on your computer, connect a compatible API, or use MCQ Cloud for screenshots.

**[Download the Chrome extension · v1.0.0](https://github.com/ranveersingh18w/cheeting-tool-extention/raw/refs/heads/main/releases/mcq-ai-hybrid-1.0.0.zip)** · [Install](#install-in-chrome) · [Choose a provider](#choose-a-provider) · [Troubleshooting](#troubleshooting)

![Illustrated walkthrough showing a user selecting an astronomy question and sending the image to a vision model. Mercury has the shortest year at about 88 Earth days.](Screenshots/walkthrough.gif)

*Illustrated example. The extension displays the response on the page. You choose the answer yourself.*

## Install in Chrome

1. Download the ZIP above and extract it to a folder you plan to keep. No build or Node.js installation is required.
2. Open `chrome://extensions`, enable **Developer mode**, then click **Load unpacked**.
3. Select the extracted folder that contains `manifest.json`. Pin **MCQ AI** and refresh any open pages where you want to use it.

## Choose a provider

![Custom AI sends text or a screenshot to your selected model. MCQ Cloud sends a screenshot and a guest ID to the hosted API on Vercel.](Screenshots/routes.svg)

| Custom AI | MCQ Cloud |
| --- | --- |
| <img src="Screenshots/local.jpg" width="380" alt="Custom AI settings with the LM Studio URL, model picker, snippet capture and manual activation"> | <img src="Screenshots/cloud.jpg" width="380" alt="MCQ Cloud settings with snippet capture and keyboard shortcut selected"> |
| Select **LM Studio** or **Ollama**, click **Load models**, choose a model and **Save**. You can also enter a model ID manually. | Choose **MCQ Cloud**, select **Snippet** and **Save**. The hosted service handles screenshots. No local model or personal API key is needed. |

The screenshots show the provider settings. **Manual** is the default. Selecting **Shortcut** reveals the key combination.

### Connect your own model

| Server | Base URL | First step |
| --- | --- | --- |
| [LM Studio](https://lmstudio.ai/docs/developer/openai-compat) | `http://127.0.0.1:1234/v1` | Load a model and start the server in Developer. Check the port. |
| [Ollama](https://docs.ollama.com/api/openai-compatibility) | `http://127.0.0.1:11434/v1` | Start Ollama with an installed model. |
| Other compatible API | `https://your-host.example/api/v1` | Enter the API prefix and, if required, a key without the Bearer prefix. |

**For screenshots, pick a vision model.** Custom AI sends the image directly to the model without a separate OCR step. A text-only model can answer typed or selected text. An embedding model cannot answer questions.

## Try it on a practice question

- **Selectable text** — Highlight the question and its choices. Open the popup and click **Use selection**. Include the option labels A–E. Review the text, click **Send** and keep the popup open for the reply. Each message starts a new request.
- **Image or diagram** — Save **Snippet**, click **Select region** and drag around the question and all choices. Release to submit or press **Esc** to cancel. Read the response on the page.
- **Whole visible tab** — Save **Full screen** and click **Send visible tab**. This immediately sends everything visible in the current tab. Check for private information first.

**Activation** controls how you start a capture. Manual uses the popup. Triple click or the shortcut starts the selected capture mode without an extra confirmation. Use <kbd>Ctrl</kbd> + <kbd>Shift</kbd> + <kbd>A</kbd> on Windows or Linux, or <kbd>⌘</kbd> + <kbd>Shift</kbd> + <kbd>A</kbd> on Mac.

## Answer appearance

Open **Settings → Answer appearance** to preview the letter and adjust its corner, colour, font size, inset and duration. Click **Save**. The default is a green letter at the top left for two seconds. The selection box disappears when you release the mouse. Only a single A–E answer appears. A failed request, explanation or ambiguous response shows nothing.

## What leaves your browser?

- **Custom AI** sends requests only to the endpoint you configure. For offline use, select a local model on a loopback server and check that it runs inference locally. A failed request never switches to MCQ Cloud.
- **MCQ Cloud** sends a PNG and generated guest ID to `https://examcracker.vercel.app/api/upload-image`. This route accepts images only. Your custom API key stays out of cloud uploads.
- **Storage** keeps preferences and the guest ID locally. The optional API key is scoped to the saved URL in Chrome session storage. Re-enter it after restarting Chrome or reloading the extension.
- **Page access** supports capture triggers and selection on ordinary websites. Page scripts may see responses displayed on the page. Avoid sensitive content and verify model answers before relying on them.

## Troubleshooting

| Symptom | What to check |
| --- | --- |
| No models appear | Start the server and verify its port. Try the exact model ID if discovery is unavailable. For Ollama 403 errors, see the [origin settings](https://docs.ollama.com/faq). |
| Text works but screenshots fail | Make sure the selected model accepts images. Try a smaller snippet. A model listing alone cannot verify vision support. |
| The shortcut does nothing | Chrome or the page may reserve it. Try Manual on a regular HTTP or HTTPS page and refresh after installation. |
| No answer appears | Check the base URL, session key and model ID. Only loopback addresses support plain HTTP. |

<details>
<summary>API contract and development tests</summary>

The direct provider supports optional discovery via `GET /models` and non-streaming `POST /chat/completions`. It reads `choices[0].message.content`. The cloud endpoint expects a multipart image and device ID and returns a completed answer.

Run `node --test tests/*` with Node 24 in the repository root. The tests use mocks. To check your own setup, send a multiple-choice question, capture a small practice question with a vision model, then stop the local server and confirm no answer appears.

</details>
