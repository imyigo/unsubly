export const FPS = 30;

/** Eklentinin kendi paletiyle aynı; tanıtım da ürünle aynı renkleri kullanıyor. */
export const C = {
  blue: "#1a73e8",
  blueDeep: "#1258c8",
  blueInk: "#0b3c86",
  ink: "#1f1f1f",
  grey: "#5f6368",
  greyLight: "#80868b",
  line: "#e8eaed",
  lineSoft: "#f1f3f4",
  white: "#ffffff",
  green: "#188038",
  red: "#d93025",
};

export const FONT = '"Helvetica Neue", Helvetica, Arial, sans-serif';

export type Sender = {
  name: string;
  mail: string;
  /** Ekranda olduğu gibi basılır ("214 emails"). */
  count: string;
  color: string;
};

/** Panel harf başlıklarını sıraya göre üretiyor: liste alfabetik kalmalı. */
export const SENDERS: Sender[] = [
  { name: "Airbnb", mail: "news@airbnb.com", count: "214 emails", color: "#ff385c" },
  { name: "Amazon Deals", mail: "deals@amazon.com", count: "1,204 emails", color: "#ff9900" },
  { name: "Booking.com", mail: "offers@booking.com", count: "96 emails", color: "#1a4fd6" },
  { name: "Canva", mail: "hello@canva.com", count: "73 emails", color: "#00c4cc" },
  { name: "Duolingo", mail: "hi@duolingo.com", count: "341 emails", color: "#58cc02" },
  { name: "Figma", mail: "news@figma.com", count: "58 emails", color: "#a259ff" },
  { name: "GitHub", mail: "noreply@github.com", count: "902 emails", color: "#24292f" },
  { name: "Grammarly", mail: "info@grammarly.com", count: "187 emails", color: "#15c39a" },
  { name: "LinkedIn Jobs", mail: "jobs@linkedin.com", count: "465 emails", color: "#0a66c2" },
  { name: "Medium Daily", mail: "noreply@medium.com", count: "128 emails", color: "#12100e" },
  { name: "Netflix", mail: "info@netflix.com", count: "39 emails", color: "#e50914" },
  { name: "Notion", mail: "team@notion.so", count: "611 emails", color: "#37352f" },
  { name: "Spotify", mail: "no-reply@spotify.com", count: "84 emails", color: "#1db954" },
  { name: "Uber", mail: "uber@uber.com", count: "156 emails", color: "#276ef1" },
];
