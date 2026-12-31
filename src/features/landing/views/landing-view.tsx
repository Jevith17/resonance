"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import {
  ArrowRight,
  AudioLines,
  History,
  Mic,
  Play,
  SlidersHorizontal,
  Sparkles,
  Volume2,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { VoiceAvatar } from "@/components/voice-avatar/voice-avatar";
import { cn } from "@/lib/utils";

import { InteractiveWaveform } from "../components/interactive-waveform";
import { LandingNavbar } from "../components/landing-navbar";
import { ResonanceOrb3D } from "../components/resonance-orb-3d";
import {
  ACOUSTIC_MOODS,
  LANDING_FEATURES,
  SHOWCASE_VOICES,
  WORKFLOW_STEPS,
} from "../data/landing-data";

const FEATURE_ICONS = {
  audio: AudioLines,
  mic: Mic,
  sliders: SlidersHorizontal,
  history: History,
} as const;

export function LandingView() {
  const [activeMoodId, setActiveMoodId] = useState(ACOUSTIC_MOODS[0].id);
  const activeMood =
    ACOUSTIC_MOODS.find((m) => m.id === activeMoodId) ?? ACOUSTIC_MOODS[0];

  const [temperature, setTemperature] = useState(activeMood.temperature);
  const [topP, setTopP] = useState(activeMood.topP);
  const [topK, setTopK] = useState(activeMood.topK);
  const [repetitionPenalty, setRepetitionPenalty] = useState(
    activeMood.repetitionPenalty,
  );

  const handleSelectMood = (moodId: string) => {
    setActiveMoodId(moodId);
    const next = ACOUSTIC_MOODS.find((m) => m.id === moodId);
    if (!next) return;
    setTemperature(next.temperature);
    setTopP(next.topP);
    setTopK(next.topK);
    setRepetitionPenalty(next.repetitionPenalty);
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-md focus:bg-foreground focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-background"
      >
        Skip to main content
      </a>

      <LandingNavbar />

      <main id="main-content">
        {/* Hero */}
        <section className="relative overflow-hidden border-b border-dashed border-border">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-144 opacity-45"
            style={{
              background:
                "radial-gradient(62% 55% at 72% 40%, rgba(34,211,238,0.18), rgba(129,140,248,0.11) 48%, transparent 78%), radial-gradient(45% 40% at 15% 18%, rgba(255,142,227,0.13), transparent 72%)",
            }}
          />

          <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 pt-12 pb-16 sm:px-6 lg:grid-cols-12 lg:gap-8 lg:px-8 lg:pt-16 lg:pb-24">
            {/* Hero copy */}
            <div className="flex flex-col items-start gap-6 lg:col-span-6">
              <Badge
                variant="outline"
                className="gap-1.5 rounded-full border-dashed bg-white/80 px-3 py-1 text-xs font-medium text-foreground shadow-xs"
              >
                <Sparkles className="size-3 text-[#327c88]" aria-hidden="true" />
                Open-source AI voice studio
              </Badge>

              <h1 className="text-4xl font-semibold tracking-tight text-balance text-foreground sm:text-5xl lg:text-[3.5rem] lg:leading-[1.06]">
                Voices that{" "}
                <span className="bg-linear-to-r from-[#0ea5e9] via-[#6366f1] to-[#ec4899] bg-clip-text text-transparent">
                  resonate
                </span>{" "}
                with life.
              </h1>

              <p className="max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
                Convert any script into natural, expressive speech, clone your
                own voice from a 10-second sample, and export clean studio WAV
                audio on free open-source inference.
              </p>

              {/* Interactive mood switcher */}
              <div className="w-full space-y-2.5">
                <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                  Sculpt the 3D voice profile
                </p>
                <div className="flex flex-wrap gap-2">
                  {ACOUSTIC_MOODS.map((mood) => {
                    const isActive = mood.id === activeMood.id;
                    return (
                      <button
                        key={mood.id}
                        type="button"
                        onClick={() => handleSelectMood(mood.id)}
                        aria-pressed={isActive}
                        className={cn(
                          "inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground",
                          isActive
                            ? "border-foreground bg-foreground text-background shadow-sm"
                            : "border-border bg-white text-foreground hover:bg-muted",
                        )}
                      >
                        <span
                          aria-hidden="true"
                          className="size-2 rounded-full"
                          style={{
                            background: `linear-gradient(135deg, ${mood.colorA}, ${mood.colorC})`,
                          }}
                        />
                        {mood.label}
                      </button>
                    );
                  })}
                </div>
                <p className="text-xs text-muted-foreground">
                  {activeMood.description}
                </p>
              </div>

              {/* Auth CTAs */}
              <div className="flex w-full flex-col gap-3 pt-1 sm:w-auto sm:flex-row">
                <Button size="lg" className="h-11 px-6" asChild>
                  <Link href="/sign-up">
                    Start creating free
                    <ArrowRight className="size-4" aria-hidden="true" />
                  </Link>
                </Button>
                <Button
                  size="lg"
                  variant="outline"
                  className="h-11 bg-white/80 px-6"
                  asChild
                >
                  <Link href="/sign-in">Sign in</Link>
                </Button>
              </div>

              {/* Quick stats */}
              <dl className="flex w-full flex-wrap gap-x-8 gap-y-4 border-t border-dashed border-border pt-6 sm:grid sm:grid-cols-3 sm:gap-4">
                <div>
                  <dt className="text-xs text-muted-foreground">Built-in voices</dt>
                  <dd className="mt-0.5 font-mono text-lg font-semibold tabular-nums">
                    20+
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Clone sample</dt>
                  <dd className="mt-0.5 font-mono text-lg font-semibold tabular-nums">
                    10 sec
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Output quality</dt>
                  <dd className="mt-0.5 font-mono text-lg font-semibold tabular-nums">
                    24 kHz WAV
                  </dd>
                </div>
              </dl>
            </div>

            {/* Interactive 3D Orb */}
            <div className="min-w-0 lg:col-span-6">
              <div className="rounded-[28px] bg-linear-185 from-[#ff8ee3] from-15% via-[#57d7e0] via-42% to-[#dbf1f2] to-88% p-[1.5px] shadow-[0_24px_80px_-28px_rgba(14,165,233,0.28)]">
                <div className="overflow-hidden rounded-[26.5px] bg-[#fafafa] px-4 py-6 sm:px-6 sm:py-8">
                  <div className="mb-2 flex items-center justify-between px-2">
                    <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-medium text-muted-foreground">
                      <span
                        aria-hidden="true"
                        className="size-1.5 rounded-full"
                        style={{ backgroundColor: activeMood.colorA }}
                      />
                      chatterbox-turbo / {activeMood.id}
                    </span>
                    <span className="rounded-full border border-border bg-white px-2.5 py-0.5 font-mono text-[11px] text-muted-foreground">
                      3D live
                    </span>
                  </div>
                  <ResonanceOrb3D mood={activeMood} />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Features */}
        <section
          id="features"
          className="mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:px-8"
        >
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
              Everything you need for lifelike voice production
            </h2>
            <p className="mt-3 text-base text-muted-foreground">
              Built around open-source speech models with fast browser workflows
              and zero vendor lock-in.
            </p>
          </div>

          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {LANDING_FEATURES.map((feature) => {
              const Icon = FEATURE_ICONS[feature.icon];
              return (
                <article
                  key={feature.title}
                  className="group relative flex flex-col gap-4 overflow-hidden rounded-2xl border bg-card p-6 transition-shadow hover:shadow-md"
                >
                  <div
                    aria-hidden="true"
                    className={cn(
                      "pointer-events-none absolute inset-x-0 top-0 h-28 bg-linear-to-b opacity-70",
                      feature.accent,
                    )}
                  />
                  <div className="relative flex size-10 items-center justify-center rounded-xl border bg-white shadow-xs">
                    <Icon className="size-5 text-foreground" aria-hidden="true" />
                  </div>
                  <div className="relative space-y-2">
                    <h3 className="text-base font-semibold tracking-tight">
                      {feature.title}
                    </h3>
                    <p className="text-sm leading-relaxed text-muted-foreground">
                      {feature.description}
                    </p>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {/* Interactive Studio Preview */}
        <section
          id="studio"
          className="border-y border-dashed border-border bg-[#fafafa]"
        >
          <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
              <div className="min-w-0 space-y-5 lg:col-span-5">
                <Badge variant="outline" className="border-dashed bg-white">
                  Interactive preview
                </Badge>
                <h2 className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
                  Dial every nuance before you hit generate
                </h2>
                <p className="text-base leading-relaxed text-muted-foreground">
                  Adjust the same core parameters inside the Resonance studio to
                  see how your waveform and delivery profile shift in real time.
                </p>
                <div className="flex flex-wrap gap-3 pt-2">
                  <Button asChild>
                    <Link href="/sign-up">
                      Open studio
                      <ArrowRight className="size-4" aria-hidden="true" />
                    </Link>
                  </Button>
                  <Button variant="outline" className="bg-white" asChild>
                    <Link href="/sign-in">Sign in to workspace</Link>
                  </Button>
                </div>
              </div>

              <div className="min-w-0 lg:col-span-7">
                <div className="rounded-[24px] bg-linear-185 from-[#ff8ee3] from-15% via-[#57d7e0] via-39% to-[#dbf1f2] to-85% p-[1.5px] shadow-[0_0_0_4px_white]">
                  <div className="rounded-[22.5px] bg-[#f9f9f9] p-1.5">
                    <div className="space-y-6 rounded-[18px] bg-white p-5 sm:p-6">
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-dashed border-border pb-4">
                        <div className="flex items-center gap-2">
                          <div className="flex size-8 items-center justify-center rounded-lg bg-muted">
                            <Volume2
                              className="size-4 text-foreground"
                              aria-hidden="true"
                            />
                          </div>
                          <div>
                            <p className="text-sm font-medium">
                              {activeMood.label} preset
                            </p>
                            <p className="text-xs text-muted-foreground">
                              24 kHz mono PCM preview
                            </p>
                          </div>
                        </div>
                        <Badge variant="outline" className="font-mono text-[11px]">
                          temp {temperature.toFixed(2)}
                        </Badge>
                      </div>

                      <p className="rounded-xl bg-[#fafafa] px-4 py-3 text-sm leading-relaxed text-foreground">
                        &ldquo;{activeMood.sampleLine}&rdquo;
                      </p>

                      <InteractiveWaveform
                        colorA={activeMood.colorA}
                        colorB={activeMood.colorB}
                        frequency={activeMood.frequency}
                        temperature={temperature}
                        topP={topP}
                      />

                      <div className="grid gap-5 border-t border-dashed border-border pt-5 sm:grid-cols-2">
                        <div className="space-y-2">
                          <div className="flex items-center justify-between text-xs">
                            <label
                              htmlFor="preview-temperature"
                              className="font-medium text-foreground"
                            >
                              Creativity
                            </label>
                            <span className="font-mono text-muted-foreground tabular-nums">
                              {temperature.toFixed(2)}
                            </span>
                          </div>
                          <Slider
                            id="preview-temperature"
                            value={[temperature]}
                            onValueChange={(v) => setTemperature(v[0])}
                            min={0.1}
                            max={1.8}
                            step={0.05}
                            className="**:data-[slot=slider-thumb]:size-3 **:data-[slot=slider-thumb]:bg-foreground **:data-[slot=slider-track]:h-1"
                          />
                        </div>

                        <div className="space-y-2">
                          <div className="flex items-center justify-between text-xs">
                            <label
                              htmlFor="preview-top-p"
                              className="font-medium text-foreground"
                            >
                              Voice variety
                            </label>
                            <span className="font-mono text-muted-foreground tabular-nums">
                              {topP.toFixed(2)}
                            </span>
                          </div>
                          <Slider
                            id="preview-top-p"
                            value={[topP]}
                            onValueChange={(v) => setTopP(v[0])}
                            min={0.2}
                            max={1.0}
                            step={0.01}
                            className="**:data-[slot=slider-thumb]:size-3 **:data-[slot=slider-thumb]:bg-foreground **:data-[slot=slider-track]:h-1"
                          />
                        </div>

                        <div className="space-y-2">
                          <div className="flex items-center justify-between text-xs">
                            <label
                              htmlFor="preview-top-k"
                              className="font-medium text-foreground"
                            >
                              Sampling breadth
                            </label>
                            <span className="font-mono text-muted-foreground tabular-nums">
                              {topK}
                            </span>
                          </div>
                          <Slider
                            id="preview-top-k"
                            value={[topK]}
                            onValueChange={(v) => setTopK(v[0])}
                            min={100}
                            max={2000}
                            step={50}
                            className="**:data-[slot=slider-thumb]:size-3 **:data-[slot=slider-thumb]:bg-foreground **:data-[slot=slider-track]:h-1"
                          />
                        </div>

                        <div className="space-y-2">
                          <div className="flex items-center justify-between text-xs">
                            <label
                              htmlFor="preview-repetition"
                              className="font-medium text-foreground"
                            >
                              Repetition guard
                            </label>
                            <span className="font-mono text-muted-foreground tabular-nums">
                              {repetitionPenalty.toFixed(2)}
                            </span>
                          </div>
                          <Slider
                            id="preview-repetition"
                            value={[repetitionPenalty]}
                            onValueChange={(v) => setRepetitionPenalty(v[0])}
                            min={1.0}
                            max={2.0}
                            step={0.05}
                            className="**:data-[slot=slider-thumb]:size-3 **:data-[slot=slider-thumb]:bg-foreground **:data-[slot=slider-track]:h-1"
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Voices Library Preview */}
        <section
          id="voices"
          className="mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:px-8"
        >
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div className="max-w-xl">
              <h2 className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
                Ready-to-use voices from day one
              </h2>
              <p className="mt-3 text-base text-muted-foreground">
                Choose from over 20 curated built-in voices or clone custom team
                voices directly inside your workspace.
              </p>
            </div>
            <Button variant="outline" size="sm" asChild className="w-fit">
              <Link href="/sign-up">
                Explore full library
                <ArrowRight className="size-3.5" aria-hidden="true" />
              </Link>
            </Button>
          </div>

          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {SHOWCASE_VOICES.map((voice) => (
              <div
                key={voice.id}
                className="flex items-center gap-4 rounded-xl border bg-card p-3 transition-shadow hover:shadow-sm"
              >
                <div
                  className={cn(
                    "relative flex size-18 shrink-0 items-center justify-center rounded-lg bg-linear-to-br",
                    voice.gradient,
                  )}
                >
                  <VoiceAvatar
                    seed={voice.id}
                    name={voice.name}
                    className="size-12 border-[1.5px] border-white shadow-xs"
                  />
                </div>
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center gap-1.5 text-sm font-medium tracking-tight">
                    <span>{voice.name}</span>
                    <span
                      aria-hidden="true"
                      className="size-1 rounded-full bg-muted-foreground/50"
                    />
                    <span className="truncate text-[#327c88]">
                      {voice.category}
                    </span>
                  </div>
                  <p className="truncate text-xs text-muted-foreground">
                    {voice.tone}
                  </p>
                  <p className="text-xs font-medium text-foreground/80">
                    {voice.region}
                  </p>
                </div>
                <Link
                  href="/sign-up"
                  aria-label={`Try ${voice.name} voice after signing up`}
                  className="flex size-8 shrink-0 items-center justify-center rounded-full border border-border text-foreground transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground"
                >
                  <Play className="size-3.5" aria-hidden="true" />
                </Link>
              </div>
            ))}
          </div>
        </section>

        {/* How it works */}
        <section
          id="how-it-works"
          className="border-t border-dashed border-border bg-[#fafafa]"
        >
          <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-2xl text-center">
              <h2 className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
                From script to studio audio in three steps
              </h2>
            </div>

            <ol className="mt-12 grid gap-6 md:grid-cols-3">
              {WORKFLOW_STEPS.map((item) => (
                <li
                  key={item.step}
                  className="relative flex flex-col gap-3 rounded-2xl border bg-white p-6"
                >
                  <span className="font-mono text-xs font-semibold text-[#327c88]">
                    STEP {item.step}
                  </span>
                  <h3 className="text-lg font-semibold tracking-tight">
                    {item.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {item.description}
                  </p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Final CTA */}
        <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:px-8">
          <div className="rounded-[28px] bg-linear-185 from-[#ff8ee3] from-15% via-[#57d7e0] via-42% to-[#dbf1f2] to-88% p-[1.5px]">
            <div className="flex flex-col items-center gap-6 rounded-[26.5px] bg-white px-6 py-14 text-center sm:px-12">
              <h2 className="max-w-xl text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
                Ready to bring your words to life?
              </h2>
              <p className="max-w-md text-base text-muted-foreground">
                Create your workspace in seconds and start generating realistic
                speech with built-in or cloned voices.
              </p>
              <div className="flex w-full flex-col justify-center gap-3 sm:w-auto sm:flex-row">
                <Button size="lg" className="h-11 px-7" asChild>
                  <Link href="/sign-up">
                    Create free account
                    <ArrowRight className="size-4" aria-hidden="true" />
                  </Link>
                </Button>
                <Button size="lg" variant="outline" className="h-11 px-7" asChild>
                  <Link href="/sign-in">Sign in</Link>
                </Button>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-dashed border-border bg-white">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 py-8 sm:flex-row sm:px-6 lg:px-8">
          <div className="flex items-center gap-2">
            <Image
              src="/logo.svg"
              alt=""
              width={20}
              height={20}
              className="rounded-sm"
            />
            <span className="text-sm font-semibold tracking-tight">
              Resonance
            </span>
            <span className="text-xs text-muted-foreground">
              Open-source AI voice studio
            </span>
          </div>

          <nav aria-label="Footer" className="flex flex-wrap items-center gap-5">
            <a
              href="#features"
              className="text-xs text-muted-foreground transition-colors hover:text-foreground"
            >
              Features
            </a>
            <a
              href="#studio"
              className="text-xs text-muted-foreground transition-colors hover:text-foreground"
            >
              Studio
            </a>
            <Link
              href="/sign-in"
              className="text-xs text-muted-foreground transition-colors hover:text-foreground"
            >
              Sign in
            </Link>
            <Link
              href="/sign-up"
              className="text-xs font-medium text-foreground transition-colors hover:text-[#327c88]"
            >
              Sign up
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
