import path from "node:path";
import { Config } from "@remotion/cli/config";
import { enableTailwind } from "@remotion/tailwind-v4";

Config.overrideWebpackConfig((currentConfiguration) => {
  const withTailwind = enableTailwind(currentConfiguration);
  const existingAlias = withTailwind.resolve?.alias;

  return {
    ...withTailwind,
    resolve: {
      ...withTailwind.resolve,
      alias: {
        ...(existingAlias && !Array.isArray(existingAlias) ? existingAlias : {}),
        "@": path.join(process.cwd(), "src"),
      },
    },
  };
});
