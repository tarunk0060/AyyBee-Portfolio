/**
 * Copy for Expertise, Process, About and Testimonials.
 * Expertise only lists capabilities evidenced by the existing portfolio
 * (long-form YouTube edits, Shorts, Reels, and the "script to screen / planning to final cut" positioning).
 * Add further capabilities (e.g. colour grading, sound design) once you want to present them.
 */

export interface Capability {
  title: string;
  summary: string;
  evidence: string;
}

export const capabilities: Capability[] = [
  {
    title: 'Long-form YouTube editing',
    summary:
      'Structuring longer videos so the story holds — pacing, cuts and rhythm that keep viewers watching to the end.',
    evidence: 'e.g. The Code Skool',
  },
  {
    title: 'Short-form & Reels',
    summary:
      'Vertical edits for YouTube Shorts and Instagram Reels, built to earn attention in the first seconds.',
    evidence: 'e.g. Knox Hill, The TV Regent, Fashion Roadman, Wello',
  },
  {
    title: 'Visual storytelling',
    summary:
      'From script to screen: shaping raw footage into a clear narrative, so every second has a reason to be there.',
    evidence: 'Script to screen',
  },
  {
    title: 'End-to-end post-production',
    summary:
      'From planning to final cut — one editor carrying the project from first brief to delivered files.',
    evidence: 'Planning → final cut',
  },
];

export interface ProcessStage {
  id: string;
  title: string;
  description: string;
  /** Relative clip length on the timeline. */
  span: number;
}

export const processStages: ProcessStage[] = [
  {
    id: 'discovery',
    title: 'Discovery',
    description:
      'A call to understand your channel, your audience and the goal of the video before anything is cut.',
    span: 1,
  },
  {
    id: 'direction',
    title: 'Creative Direction',
    description:
      'Agreeing on the structure, tone, pacing and references so the edit has a clear target.',
    span: 1.2,
  },
  {
    id: 'edit',
    title: 'Editing & Post-production',
    description:
      'Assembling the story, tightening the cut and finishing the piece to the agreed direction.',
    span: 2.2,
  },
  {
    id: 'feedback',
    title: 'Feedback & Refinement',
    description: 'Reviewing together and refining the cut based on your notes.',
    span: 1.3,
  },
  {
    id: 'delivery',
    title: 'Final Delivery',
    description: 'Exported files in the formats you need, ready to publish.',
    span: 0.9,
  },
];

export const about = {
  heading: 'Editing with purpose.',
  paragraphs: [
    'I’m Abhishek Chaudhary — AyyBee. I’m an independent video editor working with creators and brands across YouTube, Instagram and LinkedIn.',
    'My work is simple to describe: from script to screen, I make every second count. Long-form or short-form, the job is the same — find the story, protect the pace, and cut anything that doesn’t earn its place.',
  ],
  philosophy: [
    { label: 'Approach', value: 'Strategic, engaging, and built to deliver results.' },
    { label: 'Scope', value: 'From planning to final cut.' },
    { label: 'Mindset', value: 'Always creating.' },
  ],
};

/**
 * Testimonials. The section stays hidden while this list is empty.
 * Only add genuine testimonials, with permission.
 * Text:  { kind: 'text', quote: '…', name: '…', role: '…' }
 * Video: { kind: 'video', src: '/media/testimonials/name.mp4', poster: '…', name: '…', role: '…' }
 */
export type Testimonial =
  | { kind: 'text'; quote: string; name: string; role: string; avatar?: string }
  | { kind: 'video'; src: string; poster?: string; name: string; role: string };

export const testimonials: Testimonial[] = [];
