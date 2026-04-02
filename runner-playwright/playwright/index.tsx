import { beforeMount, afterMount } from "@playwright/experimental-ct-react/hooks";

export type HooksConfig = Record<string, never>;

beforeMount<HooksConfig>(async ({}) => {});

afterMount<HooksConfig>(async ({}) => {});
