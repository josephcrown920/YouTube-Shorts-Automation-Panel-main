/**
 * Centralized AI model configuration.
 * Update model names here to change them across the entire application.
 */

/** Primary model: highest quality for user-facing, quality-critical generation */
export const PRIMARY_MODEL = "gpt-4o";

/** Fast model: cost-effective for high-frequency, background, or chat tasks */
export const FAST_MODEL = "gpt-4o-mini";

/** Image generation model */
export const IMAGE_MODEL = "gpt-image-1";

/** Audio/voice model for TTS and voice chat */
export const AUDIO_MODEL = "gpt-audio";

/** Best available voice for text-to-speech output */
export const PRIMARY_VOICE = "nova" as const;

/** Transcription model for speech-to-text */
export const TRANSCRIPTION_MODEL = "gpt-4o-transcribe";
