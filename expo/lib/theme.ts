import { DarkTheme, DefaultTheme, type Theme } from "expo-router";
import { colorScheme, useColorScheme } from "nativewind";
import { type ColorValue, DynamicColorIOS, Platform, StyleSheet } from "react-native";

export { innerRadius, radius } from "./radius";

// Spacing steps in pt; the same names as the Tailwind spacing tokens.
export const space = { inline: 4, stack: 8, item: 12, inset: 16, margin: 20, group: 32, pause: 48, hero: 96 } as const;

// One device pixel: the width of every separator line (`border-hairline`, `h-hairline` in classes).
export const hairline = StyleSheet.hairlineWidth;

// Squawkers: a forum crossed with a marked-up draft. White paper, ink, one orange highlighter.
// Hex mirror of the RGB channels in global.css — change a token in both places.
export const palette = {
  light: {
    background: "#f9fafb",
    foreground: "#1b1f2a",
    card: "#ffffff",
    cardForeground: "#1b1f2a",
    primary: "#1b1f2a",
    primaryForeground: "#ffffff",
    secondary: "#eceef1",
    secondaryForeground: "#1b1f2a",
    muted: "#eceef1",
    mutedForeground: "#545b68",
    destructive: "#b72319",
    destructiveForeground: "#ffffff",
    border: "#1b1f2a",
    input: "#eceef1",
      squawk: "#ff7a1a",
    squawkForeground: "#1b1f2a",
    live: "#22c55e",
    mark: "#ffe3ce",
},
  dark: {
    background: "#14171d",
    foreground: "#f2f3f5",
    card: "#1e222a",
    cardForeground: "#f2f3f5",
    primary: "#f2f3f5",
    primaryForeground: "#1b1f2a",
    secondary: "#2a2f39",
    secondaryForeground: "#f2f3f5",
    muted: "#2a2f39",
    mutedForeground: "#b1b8c4",
    destructive: "#ff7e74",
    destructiveForeground: "#14171d",
    border: "#828b9b",
    input: "#2a2f39",
      squawk: "#ff7a1a",
    squawkForeground: "#1b1f2a",
    live: "#22c55e",
    mark: "#5b3b29",
},
} as const;

export type ColorScheme = keyof typeof palette;
export type ThemeColors = (typeof palette)[ColorScheme];

// NativeWind's store is what `dark:` utilities read, so hook colors and utilities cannot disagree.
export function useAppColorScheme(): ColorScheme {
  return useColorScheme().colorScheme === "dark" ? "dark" : "light";
}

export function useThemeColors(): ThemeColors {
  return palette[useAppColorScheme()];
}

/**
 * A color with a light and a dark value, for style props on every platform (`DynamicColorIOS` throws on Android).
 *
 * iOS swaps it natively when the appearance changes. Android and web return the value for the scheme at the time
 * of the call, so call it while rendering a component that re-renders on a scheme change (one using `useThemeColors`).
 */
export function dynamicColor(light: string, dark: string): ColorValue {
  if (Platform.OS === "ios") return DynamicColorIOS({ light, dark });
  return colorScheme.get() === "dark" ? dark : light;
}

function navigationTheme(scheme: ColorScheme, base: Theme): Theme {
  const colors = palette[scheme];
  return {
    ...base,
    colors: {
      primary: colors.primary,
      background: colors.background,
      card: colors.card,
      text: colors.foreground,
      border: colors.border,
      notification: colors.destructive,
    },
  };
}

export const navigationThemes: Record<ColorScheme, Theme> = {
  light: navigationTheme("light", DefaultTheme),
  dark: navigationTheme("dark", DarkTheme),
};
