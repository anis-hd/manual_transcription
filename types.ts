export interface TranscriptionSegment {
  start: number;
  end: number;
  speaker: string;
  transcription: string;
}

export interface TranscriptionData {
  duration: number;
  num_speakers: number;
  transcription_segments: TranscriptionSegment[];
}
