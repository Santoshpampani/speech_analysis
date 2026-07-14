# AuraPronounce AI - Systems Architecture & Design

AuraPronounce AI is a state-of-the-art English Pronunciation Assessment web application. This document details the architectural choices, system flows, AI service selection logic, scoring methodology, and security compliance.

---

## 1. System Diagram

Below is the end-to-end request lifecycle, showing how user recordings are validated, analyzed phonetic-level on Azure, contextualized on Gemini, and rendered.

```mermaid
graph TD
    User([User's Browser]) -->|1. Record or Upload Audio| FE[React Frontend - Vite/Vercel]
    FE -->|2. POST Multipart Form Audio & Consent| BE[Express Backend - Node/Render]
    
    subgraph Express Backend
        BE -->|3. Validate Mimetype & File Size| MV[Multer Validation]
        MV -->|4. Parse Metadata Duration| DV[Duration Validator 30-45s]
        DV -->|5. Convert to PCM WAV 16kHz Mono| FFM[ffmpeg Converter]
        FFM -->|6. Stream WAV Buffer| AZS[azureSpeechService]
        AZS -->|7. Send aggregate transcript & word failures| GEM[geminiService]
        GEM -->|8. Formulate Response JSON| RESP[Response Builder]
        RESP -->|9. Finally: Delete all local audio files| PURGE[Purge uploads/ folders]
    end

    subgraph External AI Services
        AZS <-->|16kHz PCM WAV Stream| AZ_API[Azure AI Speech Service]
        GEM <-->|Structured JSON Prompts| GEM_API[Google Gemini 2.5 Flash]
    end

    RESP -->|10. Return Combined JSON Payload| FE
    FE -->|11. Display Dashboard Results| User
```

---

## 2. Technology Choices & Comparative Evaluation

### Speech Assessment: Azure AI Speech vs. Alternatives
We selected **Azure AI Speech Pronunciation Assessment** over alternatives like Amazon Transcribe or Google Cloud Speech-to-Text.

| Dimension | Azure AI Speech | Amazon Transcribe | Google Cloud STT |
| :--- | :--- | :--- | :--- |
| **Pronunciation Assessment** | Native, granular API (word/phoneme accuracy, fluency, completeness, prosody). | Transcribes text but lacks phonetic grading models. | Offers general STT; requires custom phonetic matching algorithms. |
| **Language Learning Focus** | Built-in grading systems specifically optimized for language learners. | General business transcription target. | General transcription target. |
| **Unscripted Assessment** | Fully supported (Speaking scenario evaluates free-form talking). | Not supported natively. | Requires external semantic alignment. |

**Decision:** Azure AI Speech is the only major cloud SDK providing phoneme-level pronunciation and prosody assessment out of the box, making it the clear choice.

---

### Coaching Intelligence: Gemini 2.5 Flash vs. Alternatives
We selected **Gemini 2.5 Flash** over OpenAI GPT-4o-mini and Anthropic Claude 3.5 Sonnet.

* **Latency & Cost:** Gemini 2.5 Flash is highly optimized for lightweight, fast responses, keeping the server response cycle low.
* **Structured Output Support:** Native `responseSchema` integration guarantees that Gemini's output conforms to our exact JSON schema, preventing parsing crashes.
* **Developer Experience:** The new `@google/genai` SDK is lightweight, fast, and integrates seamlessly with Node.js.

---

## 3. Scoring Methodology

The overall Pronunciation Score is calculated using a weighted combination of Azure's primary grading dimensions:

$$\text{Overall Score} = (\text{Accuracy} \times 0.40) + (\text{Fluency} \times 0.25) + (\text{Completeness} \times 0.20) + (\text{Prosody} \times 0.15)$$

* **Pronunciation Accuracy (40%):** Measures how closely the phonemes spoken match native phonetic profiles.
* **Fluency (25%):** Assesses the flow, speed, and positioning of pauses.
* **Completeness (20%):** Gauges the percentage of spoken words detected.
* **Prosody (15%):** Examines rhythm, word stress, emphasis, and intonation patterns.

---

## 4. Mistake Highlighting & Interactive Diagnostics

1. **Phoneme-Level Accuracy:** Azure returns a detailed list of all recognized words, each mapping to its underlying phonemes (e.g. "three" maps to `[th, r, ee]`).
2. **Interactive UI Highlighting:** 
   - **Mispronunciations** are highlighted in red with a dashed underline.
   - **Omissions** (words skipped) are colored purple with a strike-through.
   - **Insertions** (unintended extra sounds) are colored blue with a dotted underline.
3. **Phoneme Badges:** Clicking on any word queries its phonemes array from the state and renders badges color-coded by score (green for >=80, orange for 60-79, red for <60).

---

## 5. DPDP Compliance & Security Design

AuraPronounce AI implements data privacy safeguards in accordance with the Digital Personal Data Protection Act (DPDPA):

1. **Active Consent:** A mandatory consent checkbox must be toggled before audio can be submitted, detailing third-party transit.
2. **Immediate Data Retention Purge:** The Express server acts only as a real-time proxy. Audio files are written to disk for conversion, processed, and then deleted in a `finally` block before the response is returned to the user.
3. **Data Minimization:** No logins, user accounts, cookies, IP trackers, or audio archiving databases are used.
4. **Data Residency Disclosures:** The UI explicitly notifies users that processing travels via Microsoft (Azure Speech) and Google (Gemini) API gateways, which may utilize hosting nodes outside of local borders.

---

## 6. Architecture Trade-offs & Future Improvements

### Trade-offs
* **File-Based vs. Memory Stream Processing:** Writing audio uploads to the disk before converting them to WAV introduces a minor I/O latency. However, it ensures Multer handles files cleanly and protects against server memory exhaustion under heavy concurrent uploads.
* **Topic-less Speaking Mode:** Evaluating speech without a pre-defined reference text can lead to lower accuracy scores if the background noise level is high, as the STT engine must recognize words and evaluate pronunciation simultaneously.

### Future Improvements
* **WebSocket Streaming:** Transitioning from file uploads to a WebSocket stream would allow real-time pronunciation feedback as the user speaks.
* **L1 Interference Mapping:** Incorporating the user's native language (e.g. Hindi, Spanish) to let Gemini customize its tips based on typical native tongue pronunciation patterns.
