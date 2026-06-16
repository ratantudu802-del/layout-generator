export const FIBONACCI_SCALE = [8, 13, 21, 34, 55, 89, 144] as const;

export type FibonacciSize = (typeof FIBONACCI_SCALE)[number];

export type TypographyRole = "headline" | "subheadline" | "body" | "caption";

export type TypographyRoleSettings = {
  fontSize: FibonacciSize;
  lineHeight: number;
};

export const MVP_TYPOGRAPHY: Record<TypographyRole, TypographyRoleSettings> = {
  headline: {
    fontSize: 55,
    lineHeight: 62
  },
  subheadline: {
    fontSize: 34,
    lineHeight: 40
  },
  body: {
    fontSize: 21,
    lineHeight: 26
  },
  caption: {
    fontSize: 13,
    lineHeight: 17
  }
};
