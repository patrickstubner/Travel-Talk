import { deMicWav, enMicWav } from './fake-mic'

/** Chromium flags so getUserMedia returns a file instead of a real microphone. */
export function micArgs(file: string): string[] {
  return [
    '--use-fake-ui-for-media-stream',
    '--use-fake-device-for-media-stream',
    `--use-file-for-fake-audio-capture=${file}`,
  ]
}

export { deMicWav, enMicWav }
