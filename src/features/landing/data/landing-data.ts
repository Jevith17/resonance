export interface AcousticMood {
  id: string;
  label: string;
  description: string;
  sampleLine: string;
  colorA: string;
  colorB: string;
  colorC: string;
  frequency: number;
  amplitude: number;
  speed: number;
  temperature: number;
  topP: number;
  topK: number;
  repetitionPenalty: number;
}

export const ACOUSTIC_MOODS: AcousticMood[] = [
  {
    id: "narration",
    label: "Narration",
    description: "Warm, balanced pacing for audiobooks and long-form stories.",
    sampleLine:
      "In a village tucked between mist-covered mountains, the clockmaker waited for rain.",
    colorA: "#22d3ee",
    colorB: "#818cf8",
    colorC: "#ff8ee3",
    frequency: 2.1,
    amplitude: 0.14,
    speed: 0.85,
    temperature: 0.8,
    topP: 0.95,
    topK: 1000,
    repetitionPenalty: 1.2,
  },
  {
    id: "podcast",
    label: "Podcast",
    description: "Natural conversational cadence with expressive inflection.",
    sampleLine:
      "Welcome back to the show. Today we are unpacking how voice synthesis feels human.",
    colorA: "#2dd4bf",
    colorB: "#38bdf8",
    colorC: "#a78bfa",
    frequency: 3.1,
    amplitude: 0.19,
    speed: 1.2,
    temperature: 0.95,
    topP: 0.92,
    topK: 800,
    repetitionPenalty: 1.15,
  },
  {
    id: "cinema",
    label: "Cinema",
    description: "Bold dramatic range built for characters, trailers, and games.",
    sampleLine:
      "The sky broke open above the citadel. Every signal fell silent except one voice.",
    colorA: "#818cf8",
    colorB: "#ec4899",
    colorC: "#38bdf8",
    frequency: 4.0,
    amplitude: 0.24,
    speed: 1.45,
    temperature: 1.15,
    topP: 0.98,
    topK: 1200,
    repetitionPenalty: 1.25,
  },
  {
    id: "meditation",
    label: "Meditation",
    description: "Slow, serene harmonics designed for calm guidance and wellness.",
    sampleLine:
      "Close your eyes and take a steady breath in. Let the tension dissolve on the exhale.",
    colorA: "#34d399",
    colorB: "#22d3ee",
    colorC: "#93c5fd",
    frequency: 1.45,
    amplitude: 0.09,
    speed: 0.45,
    temperature: 0.55,
    topP: 0.88,
    topK: 500,
    repetitionPenalty: 1.1,
  },
];

export const LANDING_FEATURES = [
  {
    title: "Expressive Text to Speech",
    description:
      "Turn scripts, articles, and dialogue into crisp 24 kHz WAV speech powered by open-source Chatterbox Turbo.",
    accent: "from-cyan-400/20 via-sky-300/15 to-transparent",
    icon: "audio",
  },
  {
    title: "Instant Voice Cloning",
    description:
      "Upload a 10-second audio clip or record directly in the browser to add custom team voices to your workspace.",
    accent: "from-pink-400/20 via-fuchsia-300/15 to-transparent",
    icon: "mic",
  },
  {
    title: "Precision Delivery Controls",
    description:
      "Dial in creativity, variety, and repetition penalty with studio sliders so every take matches the tone you need.",
    accent: "from-indigo-400/20 via-violet-300/15 to-transparent",
    icon: "sliders",
  },
  {
    title: "WaveSurfer History Studio",
    description:
      "Revisit past generations, scrub interactive waveforms, compare voice takes, and download clean WAV files anytime.",
    accent: "from-teal-400/20 via-emerald-300/15 to-transparent",
    icon: "history",
  },
] as const;

export const SHOWCASE_VOICES = [
  {
    id: "showcase-aaron",
    name: "Aaron",
    category: "Narration",
    region: "United States",
    tone: "Warm and steady",
    gradient: "from-cyan-400/25 to-sky-100/60",
  },
  {
    id: "showcase-evelyn",
    name: "Evelyn",
    category: "Audiobook",
    region: "United Kingdom",
    tone: "Clear and literary",
    gradient: "from-pink-400/25 to-rose-100/60",
  },
  {
    id: "showcase-archer",
    name: "Archer",
    category: "Characters",
    region: "United States",
    tone: "Deep and cinematic",
    gradient: "from-violet-400/25 to-indigo-100/60",
  },
  {
    id: "showcase-meera",
    name: "Meera",
    category: "Conversational",
    region: "India",
    tone: "Bright and natural",
    gradient: "from-teal-400/25 to-emerald-100/60",
  },
  {
    id: "showcase-chloe",
    name: "Chloe",
    category: "Podcast",
    region: "Australia",
    tone: "Lively and articulate",
    gradient: "from-blue-400/25 to-sky-100/60",
  },
  {
    id: "showcase-ivan",
    name: "Ivan",
    category: "Voiceover",
    region: "Europe",
    tone: "Crisp and confident",
    gradient: "from-amber-400/25 to-orange-100/60",
  },
] as const;

export const WORKFLOW_STEPS = [
  {
    step: "01",
    title: "Pick or clone a voice",
    description:
      "Start with 20 built-in voices or capture your own custom voice sample in seconds using upload or mic recording.",
  },
  {
    step: "02",
    title: "Shape the delivery",
    description:
      "Write your script and fine-tune temperature, top-P, top-K, and repetition penalty to steer emotion and pacing.",
  },
  {
    step: "03",
    title: "Preview and export",
    description:
      "Generate speech on free open-source GPU inference, audition with an interactive waveform player, and download WAV.",
  },
] as const;
