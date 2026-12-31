import { z } from "zod";
import { createEnv } from "@t3-oss/env-nextjs";

const optionalNonEmptyString = z.preprocess(
  (value) => (value === "" ? undefined : value),
  z.string().min(1).optional(),
);

const optionalUrl = z.preprocess(
  (value) => (value === "" ? undefined : value),
  z.url().optional(),
);

export const env = createEnv({
  server: {
    DATABASE_URL: z.string().min(1),
    APP_URL: z.string().min(1),
    R2_ACCOUNT_ID: z.string().min(1),
    R2_ACCESS_KEY_ID: z.string().min(1),
    R2_SECRET_ACCESS_KEY: z.string().min(1),
    R2_BUCKET_NAME: z.string().min(1),
    TTS_PROVIDER: z.preprocess(
      (value) => (value === "" ? undefined : value),
      z.enum(["hf-space", "modal"]).optional(),
    ),
    HF_ACCESS_TOKEN: optionalNonEmptyString,
    HF_TTS_SPACE_URL: optionalUrl,
    CHATTERBOX_API_URL: optionalUrl,
    CHATTERBOX_API_KEY: optionalNonEmptyString,
  },
  experimental__runtimeEnv: {},
  skipValidation: !!process.env.SKIP_ENV_VALIDATION,
});
