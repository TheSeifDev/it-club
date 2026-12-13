/**
 * Printed "Memories" shown on /events. Add real photos here (public/ paths or
 * Manus storage paths). Each entry renders as a printed photo on the table;
 * empty slots render as prints still developing, never as fake photos.
 */
export type Memory = {
  src: string;
  alt: string;
  caption: string;
  /** Free text like "Nov 2026" — leave empty when unknown. */
  when?: string;
  width: number;
  height: number;
};

export const MEMORIES: Memory[] = [
  {
    src: "/memories/memory-01.webp",
    alt: "IT Club members and faculty celebrating together in a decorated room",
    caption: "Celebrating with the team",
    width: 1024,
    height: 682,
  },
  {
    src: "/memories/memory-02.webp",
    alt: "Large IT Club group gathered outdoors at night on the campus lawn",
    caption: "All of us on the lawn",
    width: 1024,
    height: 576,
  },
  {
    src: "/memories/memory-03.webp",
    alt: "IT Club members gathered outdoors in the evening under string lights",
    caption: "Team night under the lights",
    width: 1024,
    height: 768,
  },
  {
    src: "/memories/memory-04.webp",
    alt: "IT Club members smiling together after a classroom session",
    caption: "After the session",
    width: 1024,
    height: 768,
  },
  {
    src: "/memories/memory-05.webp",
    alt: "Students filling a workshop room during an IT Club session",
    caption: "Full room, shared curiosity",
    width: 1024,
    height: 768,
  },
  {
    src: "/memories/memory-06.webp",
    alt: "IT Club members and attendees on stage in front of the FORSA event screen",
    caption: "FORSA · Ideas Meet Opportunities",
    width: 1024,
    height: 682,
  },
];
